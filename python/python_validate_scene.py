"""Validate a Scene Contract JSON file against the canonical schema.

Usage:
    python python_validate_scene.py ../examples/retail-queue.json

Environment:
    VAOS_SCHEMA_URL   Override the schema location (default: https://www.vaos.online/schemas/scene.schema.json)
"""

from __future__ import annotations

import argparse
import json
import os
from pathlib import Path

import requests
from jsonschema import Draft202012Validator

DEFAULT_SCHEMA_URL = "https://www.vaos.online/schemas/scene.schema.json"


def fetch_schema(url: str) -> dict:
    response = requests.get(url, timeout=10)
    response.raise_for_status()
    return response.json()


def validate(scene_path: Path, schema_url: str) -> None:
    schema = fetch_schema(schema_url)
    with scene_path.open("r", encoding="utf-8") as fh:
        scene = json.load(fh)

    validator = Draft202012Validator(schema)
    errors = sorted(validator.iter_errors(scene), key=lambda e: e.path)

    if not errors:
        print(f"✔ {scene_path.name} validates against {schema_url}")
        return

    print(f"✖ {scene_path.name} failed validation:")
    for err in errors:
        location = "/".join([str(p) for p in err.path]) or "(root)"
        print(f" - {location}: {err.message}")
    raise SystemExit(1)


def main() -> None:
    parser = argparse.ArgumentParser(description="Validate Scene Contract JSON")
    parser.add_argument("scene", type=Path, help="Path to the scene JSON file")
    parser.add_argument(
        "--schema",
        default=os.getenv("VAOS_SCHEMA_URL", DEFAULT_SCHEMA_URL),
        help="Schema URL",
    )
    args = parser.parse_args()

    validate(args.scene, args.schema)


if __name__ == "__main__":
    main()
