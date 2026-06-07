"""Publish a Scene Contract to a VAOS runtime endpoint.

Usage:
    python publish_scene.py --scene ../examples/retail-queue.json
Environment:
    VAOS_RUNTIME_URL   Runtime ingest endpoint (default: https://api.vaos.online/runtime/scenes)
    VAOS_API_TOKEN     Optional bearer token for authentication.
"""

from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
from typing import Any, Dict

import requests

DEFAULT_RUNTIME_URL = "https://example.vaos.online/runtime/scenes"  # illustrative placeholder


def load_scene(path: Path) -> Dict[str, Any]:
    with path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def publish(scene: Dict[str, Any], url: str, token: str | None) -> requests.Response:
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    response = requests.post(url, headers=headers, json=scene, timeout=10)
    response.raise_for_status()
    return response


def main() -> None:
    parser = argparse.ArgumentParser(description="Publish a Scene Contract to VAOS")
    parser.add_argument(
        "--scene",
        default=Path(__file__).resolve().parents[1] / "examples" / "retail-queue.json",
        type=Path,
        help="Path to the Scene Contract JSON file",
    )
    parser.add_argument(
        "--url",
        default=os.getenv("VAOS_RUNTIME_URL", DEFAULT_RUNTIME_URL),
        help="Runtime ingest endpoint",
    )
    args = parser.parse_args()

    token = os.getenv("VAOS_API_TOKEN")
    scene = load_scene(args.scene)
    response = publish(scene, args.url, token)

    print(f"✔ Published scene {scene.get('scenario', 'unknown')} to {args.url}")
    print(f"Response status: {response.status_code}")
    if response.content:
        print(response.text)


if __name__ == "__main__":
    main()
