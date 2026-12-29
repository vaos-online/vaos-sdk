# VAOS SDK


<!-- vaos-sdk-alpha2 -->
## VAOS SDK v0.2.0 alpha 2 — engineering preview

[Download the Python and JavaScript prerelease packages](https://github.com/vaos-online/vaos-sdk/releases/tag/v0.2.0-alpha.2) · [Developer quick-start](previews/v0.2/QUICKSTART.md)

The Apache-2.0 preview uses an explicitly versioned portable/candidate contract bundle and synthetic loopback HTTP. It does not include the governed Runtime or provide production or operational authority.
<!-- /vaos-sdk-alpha2 -->

## Original reference SDK (legacy preview)

The following original SDK reference material, including its 1.0 label and planned API examples, predates the separately versioned v0.2.0-alpha.2 governed SDK packages. It is not the alpha-2 installation or API specification. See the developer quick-start above for the qualified interface.

| | |
|---|---|
| **Original reference SDK label** | 1.0 (legacy preview) |
| **Status** | Preview |
| **Language Support** | Python · JavaScript/TypeScript |

Developer SDKs and reference integrations for the VAOS ecosystem. The SDKs focus on one job: make it trivial to interact with the Scene Contract, publish scenes into VAOS runtimes, receive scene updates, validate payloads, and call runtime APIs.

```mermaid
flowchart TD
    Camera --> SceneContract[Scene Contract]
    SceneContract --> Runtime
    Runtime --> Validation
    Validation --> Decision
    Decision --> Applications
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

---

## Illustrative future Runtime API (not runnable with alpha 2)

These examples describe an earlier design direction, not supported alpha-2 APIs. The imports, risk assessment and action calls below are not qualified by this release. Do not use them as a working installation example or infer permission to trigger actions.

**Python**

```python
from vaos import Runtime

runtime = Runtime()

scene = runtime.scenes.latest()

if scene.risk == "high":
    runtime.action("notify")
```

**JavaScript**

```javascript
import { Runtime } from 'vaos-sdk';

const runtime = new Runtime();

const scene = await runtime.scenes.latest();

if (scene.risk === 'high') {
  await runtime.action('notify');
}
```

These APIs reflect the design direction for the VAOS SDK. See [Runtime APIs](#future-runtime-apis) below for the full planned surface.

---

## Installation

```bash
git clone git@github.com:vaos-online/vaos-sdk.git
cd vaos-sdk

# Python helpers
git -C python status >/dev/null  # optional sanity check
python3 -m venv python/.venv
source python/.venv/bin/activate
pip install -r python/requirements.txt

# JavaScript helpers
cd javascript && npm install && cd ..
```

The Python scripts assume the virtual environment is active (`source python/.venv/bin/activate`) before running.

## Quick Start

1. **Validate a Scene example (Python)**
   ```bash
   source python/.venv/bin/activate
   python python/python_validate_scene.py examples/retail-queue.json \
     --schema http://127.0.0.1:8123/schemas/scene.schema.json
   ```
   > Tip: if you cannot reach the public CDN, serve the schema locally from `vaos-scene-contract` via `python -m http.server 8123`.

2. **Publish a Scene to a runtime** – Run `python/publish_scene.py` or `javascript/publishScene.mjs` and override `VAOS_RUNTIME_URL` to point at your endpoint.
3. **Subscribe to runtime outputs** – Use `python/receive_scene.py` or `javascript/receiveScene.mjs` to consume webhooks/WebSocket streams (defaults bind to localhost).
4. **Explore the Runtime API helper** – `python/runtime_client.py` and `javascript/runtimeClient.mjs` show CRUD + validation helpers; set `VAOS_API_BASE` + `VAOS_API_TOKEN` before running.
5. **Review the [API reference](API_REFERENCE.md)** for exported helpers and environment variables.

### Sample Output

```
✔ retail-queue.json validates against http://127.0.0.1:8123/schemas/scene.schema.json
```

Include this output (or the error list) in PRs when introducing new scene examples.

### Docker Quick Start

Use the provided Dockerfile to run the validator without touching your host Python:

```bash
docker build -t vaos-sdk .
docker run --rm vaos-sdk \ 
  examples/retail-queue.json \
  --schema https://raw.githubusercontent.com/vaos-online/vaos-scene-contract/main/schemas/scene.schema.json
```

Pass a local Scene path (mounted via `-v`) or override `VAOS_SCHEMA_URL` to point at staging schemas.

### Detailed Guides

- `examples/` – Copy/paste payloads.
- `tutorials/` – Step-by-step walkthroughs such as Publish & Validate, Subscribe & React.
- `API_REFERENCE.md` – Script/module catalog.

## Tutorials
`tutorials/` hosts guided walkthroughs:
1. **Publish & Validate** — craft a scene, validate it, and publish to a mock runtime.
2. **Subscribe & React** — listen for runtime callbacks and fire automation logic.

---

## Future Runtime APIs

The following API surface is planned for the VAOS SDK. These are design targets — not all are implemented in the current reference implementation.

| Class | Purpose |
|-------|---------|
| `Runtime()` | Connect to a VAOS hub, manage session, configure endpoints |
| `Scene()` | Build, validate, publish, and subscribe to Scene Contracts |
| `Action()` | Emit validated actions back to the runtime |
| `Validation()` | Run local schema and policy checks before publishing |
| `Memory()` | Query temporal context, dwell aggregates, and recurrence patterns |
| `Plugin()` | Register cognition plugins and inspect plugin execution state |

These classes mirror the VAOS runtime domains defined in the [architecture docs](https://github.com/vaos-online/vaos-docs).

---

## Reference Implementation Status

These SDKs are reference implementations. They follow the canonical Scene Contract stored in [`vaos-scene-contract`](https://github.com/vaos-online/vaos-scene-contract). Runtimes, validations, and SDKs can evolve independently, but they must remain compatible with the published schema and versioning policy.

## Contributing
1. Fork, branch, and add tests.
2. Ensure new features stay backward-compatible with the Scene Contract schema.
3. Open a PR with clear examples or tutorial updates when behavior changes.
