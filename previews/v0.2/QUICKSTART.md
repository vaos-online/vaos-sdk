# VAOS SDK v0.2.0 alpha 2 — developer quick-start

This is an Apache-2.0 engineering prerelease. It was qualified with synthetic
IPv4 loopback HTTP against VAOS Governed Runtime 0.1.0a1. The SDK does not
install the Runtime, camera adapters, models or OSTVAL implementation. A
compatible running Runtime is needed for live API calls. Hardware, production
transport, physical perception and operational authority are not qualified.

## 1. Install the GitHub release

Download the two archives from the
[alpha-2 release](https://github.com/vaos-online/vaos-sdk/releases/tag/v0.2.0-alpha.2)
into a development directory. The packages have not been published to PyPI or
npm. Verify the downloads before installing:

```bash
sha256sum -c <<'HASHES'
e156acfff702bf9a632126a4f71e38bd967d5bad48bb7e739a5d5247601c1d88  vaos_sdk_preview-0.2.0a2-py3-none-any.whl
e42f8ef1fe29bbf2804e8cfa4b23a05f9aa253dca693fd7b1b9280009dd8515e  vaos-sdk-preview-js-0.2.0-alpha.2.tgz
HASHES
```

Python 3.12 (in a new virtual environment; pip may obtain the pinned
jsonschema and referencing dependencies from your configured index):

```bash
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install ./vaos_sdk_preview-0.2.0a2-py3-none-any.whl
```

Node.js 20 or newer (in a new npm project, with the downloaded tarball):

```bash
npm init -y
npm install --ignore-scripts ./vaos-sdk-preview-js-0.2.0-alpha.2.tgz
```

## 2. Obtain the explicit contract bundle

Download the three schema files from the immutable-by-convention release tag
(not an unversioned raw Scene Contract). The hashes establish byte identity,
not signature-based authentication. Verify them against a trusted copy of
the release notes.

```bash
mkdir -p contracts/sdk/v0.2
for name in canonical.schema.json candidate-request.schema.json candidate-receipt.schema.json; do
  curl -fL "https://raw.githubusercontent.com/vaos-online/vaos-sdk/v0.2.0-alpha.2/contracts/sdk/v0.2/$name" \
    -o "contracts/sdk/v0.2/$name" || exit 1
done
sha256sum -c <<'HASHES'
f35fc250e7b1eed37e518e64c2e3f7ea6dd4bf5ddddc4324ff6dbe1857fc6d14  contracts/sdk/v0.2/canonical.schema.json
494e991c1c51979eb4acc16886acb30fc256a9cbf3261fc587b304d1f5c41709  contracts/sdk/v0.2/candidate-request.schema.json
d71d25d5269629b821711cd416a5e94ec5950e8df1522218440b3f9d6abaa42f  contracts/sdk/v0.2/candidate-receipt.schema.json
HASHES
```

The frozen package README describes the earlier schema-review hold. These
three schema files are now published separately alongside the release.

## 3. Validate a synthetic scene locally (no Runtime required)

Python (save as `validate_preview.py` in the development directory):

<!-- offline-python -->
```python
from vaos_sdk_preview import ContractBundle

bundle = ContractBundle(
    canonical_path="contracts/sdk/v0.2/canonical.schema.json",
    request_path="contracts/sdk/v0.2/candidate-request.schema.json",
    request_sha256="494e991c1c51979eb4acc16886acb30fc256a9cbf3261fc587b304d1f5c41709",
    receipt_path="contracts/sdk/v0.2/candidate-receipt.schema.json",
    receipt_sha256="d71d25d5269629b821711cd416a5e94ec5950e8df1522218440b3f9d6abaa42f",
)
scene = {
    "camera_id": "sdk-example",
    "location": "synthetic-test",
    "time_of_day": "unknown",
    "objects": [],
    "event": "synthetic_observation",
    "confidence": 0.0,
}
bundle.validate_scene(scene)
print("Synthetic scene structure accepted locally")
```

Run `python validate_preview.py`.

JavaScript (save as `validate-preview.mjs`):

<!-- offline-javascript -->
```javascript
import { ContractBundle } from "vaos-sdk-preview-js";

const bundle = new ContractBundle({
  canonicalPath: "contracts/sdk/v0.2/canonical.schema.json",
  requestPath: "contracts/sdk/v0.2/candidate-request.schema.json",
  requestSha256: "494e991c1c51979eb4acc16886acb30fc256a9cbf3261fc587b304d1f5c41709",
  receiptPath: "contracts/sdk/v0.2/candidate-receipt.schema.json",
  receiptSha256: "d71d25d5269629b821711cd416a5e94ec5950e8df1522218440b3f9d6abaa42f"
});
const scene = {
  camera_id: "sdk-example",
  location: "synthetic-test",
  time_of_day: "unknown",
  objects: [],
  event: "synthetic_observation",
  confidence: 0.0
};
bundle.validateScene(scene);
console.log("Synthetic scene structure accepted locally");
```

Run `node validate-preview.mjs`. Structural acceptance does not establish
real-world absence, identity, confidence calibration, validated belief or safety.

## 4. Connect to an existing compatible local Runtime

Replace port 8765 with the actual port on your own running Hub or portable
Runtime. These health examples do not submit observations.

Python:

```python
from vaos_sdk_preview import HubClient
print(HubClient("http://127.0.0.1:8765").health())
```

JavaScript (in an ESM `.mjs` file):

```javascript
import { HubClient } from "vaos-sdk-preview-js";
console.log(await new HubClient("http://127.0.0.1:8765").health());
```

## 5. Select the correct interface

| Profile | Runtime route | Python method | JavaScript method |
| --- | --- | --- | --- |
| Hub | GET /health | health | health |
| Hub | GET /latest?cam_id=… | latest | latest |
| Hub | POST /ingest/scene | ingest_scene | ingestScene |
| Portable | POST /ingest | ingest_canonical_scene | ingestCanonicalScene |
| Candidate | POST /observations/candidates | submit_candidates | submitCandidates |

PortableClient and CandidateClient require the ContractBundle above. Writes
require explicit opt-in (`allow_write=True` in Python; `{allowWrite: true}` in
JavaScript). The Hub wraps its payload; the portable endpoint accepts the
canonical scene; candidates use records containing a scene and evidence. Do
not substitute one profile's payload for another or submit synthetic data as
physical evidence. Positive legacy Hub ingestion was not qualified. No
404 response establishes that a scene is empty.

Candidate admission is not validation of a belief and cannot authorize actions
or memory commits. Receipt digests link identities but do not authenticate them.
Ordering is scoped to the Runtime process session; persistent replay prevention
is not established. JavaScript users must retain unsafe-range nanosecond
integers as BigInt and use the SDK's lossless encodeJSON/decodeJSON codec.

See the [release notes](https://github.com/vaos-online/vaos-sdk/releases/tag/v0.2.0-alpha.2)
for the exact versions and qualification boundaries.
