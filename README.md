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

## Quick Start

1. **Install dependencies**
   ```bash
   git clone git@github.com:vaos-online/vaos-sdk.git
   cd vaos-sdk
   cd python && pip install -r requirements.txt
   cd ../javascript && npm install
   ```
2. **Validate a Scene example**
   ```bash
   cd .. # repo root
   python/python_validate_scene.py examples/retail-queue.json
   ```
   This checks the payload against `https://www.vaos.online/schemas/scene.schema.json`.
3. **Publish a Scene to a runtime** – Run `python/publish_scene.py` or `javascript/publishScene.mjs` and override `VAOS_RUNTIME_URL` to point at your endpoint.
4. **Subscribe to runtime outputs** – Use `python/receive_scene.py` or `javascript/receiveScene.mjs` to consume webhooks/WebSocket streams (defaults are local-friendly).
5. **Explore the Runtime API helper** – `python/runtime_client.py` and `javascript/runtimeClient.mjs` show CRUD + validation helpers; set `VAOS_API_BASE` + `VAOS_API_TOKEN` before running.

### Detailed Guides

- `examples/` – Copy/paste payloads.
- `tutorials/` – Step-by-step walkthroughs such as Publish & Validate, Subscribe & React.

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
