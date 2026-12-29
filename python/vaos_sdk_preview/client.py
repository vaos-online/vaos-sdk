"""VAOS SDK v0.2 engineering preview: explicit, loopback-only profiles.

No sensor capture, authority promotion, implicit conversion or remote discovery.
"""
from __future__ import annotations

import hashlib
import http.client
import json
import math
import re
from pathlib import Path
from urllib.parse import urlencode, urlsplit

from jsonschema import Draft202012Validator
from referencing import Registry

CANONICAL_SHA256 = "f35fc250e7b1eed37e518e64c2e3f7ea6dd4bf5ddddc4324ff6dbe1857fc6d14"
MAX_BODY = 2 * 1024 * 1024


class SDKError(RuntimeError):
    """A request failed closed."""


class HTTPStatusError(SDKError):
    def __init__(self, status):
        self.status = status
        super().__init__(f"runtime_http_status_{status}")


class ObservationUnavailable(HTTPStatusError):
    """No current observation; this does not mean the scene is empty."""


class ContractError(SDKError):
    """A request or response failed the expected contract."""


def _require(condition, message):
    if not condition:
        raise ContractError(message)


def _unique_object(pairs):
    result = {}
    for k, v in pairs:
        _require(k not in result, "duplicate_json_key")
        result[k] = v
    return result


def _reject_constant(_value):
    raise ContractError("non_finite_json_number")


def _finite_float(text):
    value = float(text)
    _require(math.isfinite(value), "non_finite_json_number")
    return value


def _decode(data):
    try:
        return json.loads(data, object_pairs_hook=_unique_object,
                          parse_constant=_reject_constant, parse_float=_finite_float)
    except (UnicodeError, ValueError, RecursionError) as exc:
        raise ContractError("invalid_json") from exc


def _encode(value):
    try:
        return json.dumps(value, allow_nan=False, separators=(",", ":")).encode("utf-8")
    except (TypeError, ValueError, UnicodeError, RecursionError) as exc:
        raise ContractError("invalid_request_json") from exc


def _trusted_validator(path, expected):
    _require(isinstance(expected, str) and re.fullmatch(r"[0-9a-f]{64}", expected) is not None,
             "invalid_expected_schema_digest")
    try:
        with Path(path).open("rb") as f:
            data = f.read(MAX_BODY + 1)
    except OSError as exc:
        raise ContractError("schema_unavailable") from exc
    _require(len(data) <= MAX_BODY and hashlib.sha256(data).hexdigest() == expected,
             "schema_digest_mismatch")
    schema = _decode(data)
    _require(isinstance(schema, dict), "schema_not_object")
    try:
        Draft202012Validator.check_schema(schema)
        return Draft202012Validator(schema, registry=Registry())
    except Exception as exc:
        raise ContractError("invalid_local_schema") from exc


def _validate(validator, value, message):
    try:
        ok = validator.is_valid(value)
    except Exception as exc:
        raise ContractError("schema_resolution_failed") from exc
    _require(ok, message)


class ContractBundle:
    """Load explicitly supplied local schema bytes. No schema downloads.

    Candidate schema digests must come from a separately trusted specification
    manifest, not an HTTP response or an untrusted archive.
    """

    def __init__(self, *, canonical_path, request_path, request_sha256,
                 receipt_path, receipt_sha256):
        self.canonical = _trusted_validator(canonical_path, CANONICAL_SHA256)
        self.request = _trusted_validator(request_path, request_sha256)
        self.receipt = _trusted_validator(receipt_path, receipt_sha256)

    def validate_scene(self, scene):
        _require(isinstance(scene, dict), "canonical_scene_not_object")
        _validate(self.canonical, scene, "invalid_canonical_scene")

    def validate_candidates(self, records):
        _require(isinstance(records, list) and 1 <= len(records) <= 64,
                 "candidate_batch_size")
        _validate(self.request, {"records": records}, "invalid_candidate_request")
        last, models = {}, {}
        for record in records:
            _require(isinstance(record, dict) and set(record) == {"scene", "evidence"},
                     "invalid_candidate_record")
            self.validate_scene(record["scene"])
            e = record["evidence"]
            _require(isinstance(e, dict) and set(e) == {
                "sensor_timestamp_ns", "image_sha256", "model_sha256",
                "qualified_candidates", "provenance_authenticated"}, "invalid_evidence_fields")
            stamp = e["sensor_timestamp_ns"]
            camera = record["scene"].get("camera_id")
            _require(isinstance(camera, str) and bool(camera), "invalid_candidate_camera")
            _require(type(stamp) is int and stamp > 0, "invalid_sensor_timestamp")
            _require(type(e["qualified_candidates"]) is int and e["qualified_candidates"] >= 0,
                     "invalid_candidate_count")
            _require(e["provenance_authenticated"] is False, "unsupported_provenance_claim")
            for k in ("image_sha256", "model_sha256"):
                _require(isinstance(e[k], str) and re.fullmatch(r"[0-9a-f]{64}", e[k]) is not None,
                         "invalid_evidence_digest")
            _require(camera not in last or stamp > last[camera], "reversed_batch_timestamp")
            _require(camera not in models or models[camera] == e["model_sha256"], "batch_model_changed")
            last[camera], models[camera] = stamp, e["model_sha256"]

    def validate_receipt(self, records, receipt):
        _validate(self.receipt, receipt, "invalid_candidate_receipt_schema")
        _require(isinstance(receipt, dict), "invalid_candidate_receipt")
        for k, s in {
            "schema": "vaos-runtime-candidate-observation-v1",
            "qualification": "candidate_only", "ordering_scope": "runtime_process_session",
            "ostval_temporal_validation": "not_established",
        }.items():
            _require(receipt.get(k) == s, "invalid_candidate_receipt_" + k)
        for k in ("validated_belief", "temporal_memory_committed", "action_authorized",
                  "persistent_replay_protection", "physical_qualification_granted",
                  "customer_release_authorized"):
            _require(receipt.get(k) is False, "invalid_candidate_authority_" + k)
        accepted = receipt.get("records")
        _require(isinstance(accepted, list) and len(accepted) == len(records),
                 "candidate_response_count_mismatch")
        for i, (a, b) in enumerate(zip(records, accepted), 1):
            _require(isinstance(b, dict), "invalid_candidate_record_receipt")
            _require(type(b.get("index")) is int and b["index"] == i,
                     "candidate_receipt_order_mismatch")
            _require(b.get("camera_id") == a["scene"]["camera_id"],
                     "candidate_receipt_camera_mismatch")
            _require(type(b.get("sensor_timestamp_ns")) is int, "candidate_receipt_timestamp_type")
            for k in ("sensor_timestamp_ns", "image_sha256", "model_sha256"):
                _require(b.get(k) == a["evidence"][k], "candidate_receipt_identity_mismatch")
            _require(b.get("candidate_status") == "needs_evidence" and
                     b.get("decision_intent") == "request_more_evidence" and
                     b.get("action_type") == "hold", "candidate_receipt_overclaim")
            _require(b.get("validated_belief") is False and b.get("memory_commit_authorized") is False,
                     "candidate_record_authority_overclaim")


class _Transport:
    def __init__(self, base_url, *, timeout=5.0):
        _require(isinstance(base_url, str), "invalid_base_url")
        try:
            u = urlsplit(base_url)
            port = u.port
        except ValueError as exc:
            raise ContractError("invalid_base_url") from exc
        _require(u.scheme == "http" and u.hostname == "127.0.0.1" and
                 u.netloc == f"127.0.0.1:{port}" and type(port) is int and
                 1 <= port <= 65535 and u.path in ("", "/") and
                 not u.query and not u.fragment and "?" not in base_url and "#" not in base_url and
                 base_url in (f"http://127.0.0.1:{port}", f"http://127.0.0.1:{port}/"),
                 "engineering_loopback_origin_required")
        _require(type(timeout) in (int, float) and math.isfinite(timeout) and
                 0 < timeout <= 60, "invalid_timeout")
        self._port, self._timeout = port, timeout

    def call(self, method, path, body=None):
        data = None if body is None else _encode(body)
        _require(data is None or len(data) <= MAX_BODY, "request_too_large")
        headers = {"Accept": "application/json", "Connection": "close"}
        if data is not None:
            headers["Content-Type"] = "application/json"
        # HTTPConnection is direct: no proxies, redirects or automatic retries.
        conn = http.client.HTTPConnection("127.0.0.1", self._port, timeout=self._timeout)
        try:
            conn.request(method, path, body=data, headers=headers)
            response = conn.getresponse()
            if response.status != 200:
                raise HTTPStatusError(response.status)
            _require(response.headers.get("Content-Type", "").split(";", 1)[0].strip().lower()
                     == "application/json", "unexpected_response_content_type")
            raw = response.read(MAX_BODY + 1)
            _require(len(raw) <= MAX_BODY, "response_too_large")
            result = _decode(raw)
            _require(isinstance(result, dict), "response_not_object")
            return result
        except (OSError, http.client.HTTPException) as exc:
            raise SDKError("runtime_transport_failed") from exc
        finally:
            conn.close()


class _Profile:
    def __init__(self, base_url, *, timeout=5.0):
        self._http = _Transport(base_url, timeout=timeout)

    def health(self):
        """Report API response only, not camera, hardware or safety status."""
        return self._http.call("GET", "/health")

    @staticmethod
    def _write(allow_write):
        _require(allow_write is True, "explicit_write_opt_in_required")


class HubClient(_Profile):
    def latest(self, camera_id):
        _require(isinstance(camera_id, str) and 0 < len(camera_id) <= 256,
                 "invalid_camera_id")
        try:
            result = self._http.call("GET", "/latest?" + urlencode({"cam_id": camera_id}))
        except HTTPStatusError as exc:
            if exc.status == 404:
                raise ObservationUnavailable(404) from exc
            raise
        _require(result.get("camera_id") == camera_id, "latest_camera_mismatch")
        return result

    def ingest_scene(self, payload, *, allow_write=False):
        """Explicit Hub write; semantic acceptance and production trust unqualified."""
        self._write(allow_write)
        _require(isinstance(payload, dict) and bool(payload), "invalid_hub_payload")
        return self._http.call("POST", "/ingest/scene", {"payload": payload})


class PortableClient(_Profile):
    def __init__(self, base_url, *, contracts: ContractBundle, timeout=5.0):
        super().__init__(base_url, timeout=timeout)
        _require(isinstance(contracts, ContractBundle), "trusted_contract_bundle_required")
        self._contracts = contracts

    def ingest_canonical_scene(self, scene, *, allow_write=False):
        self._write(allow_write)
        self._contracts.validate_scene(scene)
        return self._http.call("POST", "/ingest", scene)


class CandidateClient(_Profile):
    def __init__(self, base_url, *, contracts: ContractBundle, timeout=5.0):
        super().__init__(base_url, timeout=timeout)
        _require(isinstance(contracts, ContractBundle), "trusted_contract_bundle_required")
        self._contracts = contracts

    def submit_candidates(self, records, *, allow_write=False):
        self._write(allow_write)
        # Freeze the exact submitted identity across transport and receipt checks.
        self._contracts.validate_candidates(records)
        snapshot = _decode(_encode(records))
        self._contracts.validate_candidates(snapshot)
        receipt = self._http.call("POST", "/observations/candidates", {"records": snapshot})
        self._contracts.validate_receipt(snapshot, receipt)
        return receipt
