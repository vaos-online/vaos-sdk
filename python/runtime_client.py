"""Sample Runtime API client.

Usage:
    python runtime_client.py list-cameras
    python runtime_client.py latest-scene --camera-id demo-frontdoor
"""

from __future__ import annotations

import argparse
import json
import os
from typing import Any

import requests

API_BASE = os.getenv("VAOS_API_BASE", "https://example.vaos.online/runtime")  # illustrative placeholder
API_TOKEN = os.getenv("VAOS_API_TOKEN")


def request(method: str, path: str, **kwargs: Any) -> requests.Response:
    url = f"{API_BASE.rstrip('/')}/{path.lstrip('/')}"
    headers = kwargs.pop("headers", {})
    if API_TOKEN:
        headers["Authorization"] = f"Bearer {API_TOKEN}"
    headers.setdefault("Accept", "application/json")
    response = requests.request(method, url, headers=headers, timeout=10, **kwargs)
    response.raise_for_status()
    return response


def list_cameras() -> None:
    resp = request("GET", "/cameras")
    print(json.dumps(resp.json(), indent=2))


def latest_scene(camera_id: str) -> None:
    resp = request("GET", f"/cameras/{camera_id}/scene")
    print(json.dumps(resp.json(), indent=2))


def trigger_validation(scene_path: str) -> None:
    with open(scene_path, "r", encoding="utf-8") as fh:
        scene = json.load(fh)
    resp = request("POST", "/validation/run", json={"scene": scene})
    print(json.dumps(resp.json(), indent=2))


def main() -> None:
    parser = argparse.ArgumentParser(description="Interact with the VAOS Runtime API")
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("list-cameras", help="List registered cameras")

    latest = sub.add_parser("latest-scene", help="Fetch the latest scene for a camera")
    latest.add_argument("--camera-id", required=True)

    validate_cmd = sub.add_parser("validate", help="Request validation for a scene JSON file")
    validate_cmd.add_argument("scene", help="Path to scene JSON")

    args = parser.parse_args()

    if args.command == "list-cameras":
        list_cameras()
    elif args.command == "latest-scene":
        latest_scene(args.camera_id)
    elif args.command == "validate":
        trigger_validation(args.scene)


if __name__ == "__main__":
    main()
