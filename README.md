# VAOS SDK

Developer SDKs and reference integrations for the VAOS ecosystem. The SDKs focus on one job: make it trivial to interact with the Scene Contract, publish scenes into VAOS runtimes, receive scene updates, validate payloads, and call runtime APIs.

```
Camera → Scene Contract → Runtime → Validation → Decision → Apps
```

## What You Get

```
vaos-sdk/
├── python/          # Python client + helpers
├── javascript/      # JavaScript/TypeScript helpers
├── examples/        # Scene payloads ready for validation
├── tutorials/       # Step-by-step guides
└── README.md        # You are here
```

## SDK Philosophy

The VAOS SDK is designed around the Scene Contract. Applications exchange Scene Contracts with runtimes, validators, memory systems, and other ecosystem components. The Scene Contract remains the stable interface; SDKs may evolve independently as long as they stay compatible with the published specification.

## Getting Started

### 1. Install Dependencies

Python:
```bash
cd vaos-sdk/python
pip install -r requirements.txt  # optional; scripts only need requests + jsonschema
```

JavaScript:
```bash
cd vaos-sdk/javascript
npm install
```

### 2. Validate a Scene Example
Use any Draft 2020-12 compatible validator. From the repository root:
```bash
python/python_validate_scene.py examples/retail-queue.json
```
This checks the example scene against `schemas/scene.schema.json` hosted at `https://www.vaos.online/schemas/scene.schema.json`.

### 3. Exchange Scenes with a Runtime (Example)
- Python example: `python/publish_scene.py`
- JavaScript example: `javascript/publishScene.mjs`

The scripts POST a Scene Contract to an example runtime endpoint (`https://example.vaos.online/runtime/scenes`). Override the URL via `VAOS_RUNTIME_URL` (Python) or `VAOS_RUNTIME_URL` (Node) to match your deployment. Treat the provided endpoint as illustrative — actual runtimes must document their ingest paths.

### 4. Receive Scenes / Subscribe (Example)
Use the Webhook/WebSocket samples to consume Scene Contracts emitted by a runtime:
- Python webhook receiver: `python/receive_scene.py`
- Node.js WebSocket client: `javascript/receiveScene.mjs`

Each sample defaults to `http://0.0.0.0:8080/scene` (webhook) or `wss://example.vaos.online/runtime/streams/scenes` (WebSocket) so you can test interoperability locally.

### 5. Runtime API Example
`python/runtime_client.py` and `javascript/runtimeClient.mjs` demonstrate list/fetch/validate flows against a placeholder API base (`https://example.vaos.online/runtime`). Configure `VAOS_API_BASE` and `VAOS_API_TOKEN` to point at a real runtime before use.

## Tutorials
`tutorials/` hosts guided walkthroughs:
1. **Publish & Validate** — craft a scene, validate it, and publish to a mock runtime.
2. **Subscribe & React** — listen for runtime callbacks and fire automation logic.

## Reference Implementation Status
These SDKs are reference implementations. They follow the canonical Scene Contract stored in [`vaos-scene-contract`](https://github.com/vaos-online/vaos-scene-contract). Runtimes, validations, and SDKs can evolve independently, but they must remain compatible with the published schema and versioning policy.

## Contributing
1. Fork, branch, and add tests.
2. Ensure new features stay backward-compatible with the Scene Contract schema.
3. Open a PR with clear examples or tutorial updates when behavior changes.
