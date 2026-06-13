# VAOS SDK API Reference

This document lists the helper scripts and exported functions in the Python and JavaScript SDKs. Refer to the source for full docstrings.

## Python (`python/`)

| Module | Entry Points | Description |
|--------|--------------|-------------|
| `python_validate_scene.py` | `validate(scene_path, schema_url)` | Fetches the canonical schema and validates a Scene JSON. Use via CLI. |
| `publish_scene.py` | `publish(scene, runtime_url, api_token)` | Posts a Scene Contract to a runtime ingest endpoint. |
| `receive_scene.py` | `start_webhook(host, port)` | Minimal Flask server that receives scene callbacks for testing. |
| `runtime_client.py` | `list_scenes()`, `get_scene()`, `validate_scene()`, `ack_event()` | REST helper for runtimes that expose `/runtime/scenes` endpoints. |
| `python_validate_batch.py` | `validate_folder(path, schema_url)` | Validates every JSON file under a folder. |
| `python_scene_generator.py` | `generate(payload_opts)` | Lightweight generator for synthetic scenes (used in tutorials). |

Each module exposes a `main()` that wires argparse to the helper functions so scripts can be reused from other projects.

## JavaScript / TypeScript (`javascript/`)

| File | Export | Description |
|------|--------|-------------|
| `publishScene.mjs` | `publishScene(scene, runtimeUrl, apiToken)` | Sends a Scene Contract via `fetch`. |
| `receiveScene.mjs` | `receiveScene(wsUrl)` | Connects to a WebSocket endpoint and prints incoming scenes. |
| `runtimeClient.mjs` | `listScenes()`, `getScene(id)`, `validateScene(scene)` | Mirrors the Python runtime client for Node environments. |
| `schemaValidator.mjs` | `validateScene(scene, schemaUrl)` | Fetches the schema and validates documents using `ajv`. |

## Environment Variables

- `VAOS_RUNTIME_URL` – Overrides default ingest endpoint for publish scripts.
- `VAOS_API_BASE` / `VAOS_API_TOKEN` – Used by runtime clients.
- `VAOS_SCHEMA_URL` – Override schema location for validators.

Use this reference when wiring the SDK into CI pipelines or custom tooling.
