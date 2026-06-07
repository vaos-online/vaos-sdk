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

### 3. Publish a Scene
- Python example: `python/publish_scene.py`
- JavaScript example: `javascript/publishScene.mjs`

Both scripts POST the Scene Contract to a runtime endpoint (default: `https://api.vaos.online/runtime/scenes`). Override the URL via environment variables (see script headers).

### 4. Receive Scenes / Subscribe
Use the Webhook/WebSocket samples to consume Scene Contracts emitted by a VAOS runtime:
- Python webhook receiver: `python/receive_scene.py`
- Node.js WebSocket client: `javascript/receiveScene.mjs`

### 5. Runtime API Example
`python/runtime_client.py` and `javascript/runtimeClient.mjs` demonstrate how to list cameras, fetch latest scenes, and trigger validations via the Runtime API. All requests use bearer tokens supplied via the `VAOS_API_TOKEN` environment variable.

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
