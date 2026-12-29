# VAOS SDK v0.2.0 — engineering preview (alpha 2)

Python: `vaos-sdk-preview==0.2.0a2` (import `vaos_sdk_preview`).
JavaScript: `vaos-sdk-preview-js@0.2.0-alpha.2` (Node.js 20+).
Licence: Apache-2.0, with the licence text included in both packages.

This is a local-development SDK for VAOS Governed Runtime 0.1.0a1.
The qualification scope is synthetic IPv4 loopback HTTP. The SDK does not
contain the Runtime, OSTVAL implementation, camera adapters, models,
production authentication or TLS. No cloud endpoint is assumed.

## Read-only health example

After installing the corresponding local package archive, provide your
own running loopback Runtime origin (replace the example port).

Python:

```python
from vaos_sdk_preview import HubClient
hub = HubClient("http://127.0.0.1:8765")
print(hub.health())
```

JavaScript:

```js
import { HubClient } from "vaos-sdk-preview-js";
const hub = new HubClient("http://127.0.0.1:8765");
console.log(await hub.health());
```

Health indicates API reachability, not camera availability, safety,
validated belief, hardware qualification or permission to act.
A missing latest observation does not establish an empty scene.

## Portable and candidate profiles

PortableClient and CandidateClient require ContractBundle constructed from
the exact canonical scene schema and separately trusted candidate request
and receipt schemas, with expected SHA-256 digests. These interface
schemas are NOT included in this candidate: their separate disclosure
review is pending. Without those schema files and digests, these
profiles cannot be configured by a new external integrator.
The existing public raw Scene Contract is not a substitute for the
portable canonical contract.

All writes require explicit opt-in. Candidate receipts remain candidate-only.
No implicit schema conversion, profile fallback, redirects, automatic write
retries, network schema resolution, or operational authority is provided.
In JavaScript use the lossless encodeJSON/decodeJSON codec and BigInt for
unsafe-range nanosecond integers; never round them to Number.

Tested scope: Python 3.12 and Node.js 20.20.2 with synthetic data against the
installed Runtime. Positive legacy Hub ingestion, production transport,
hardware perception, persistent replay protection, validated memory and
operational deployment are not qualified by these checks.

This candidate is prepared for public review, not yet published.
