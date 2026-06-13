# Contributing to the VAOS SDK

SDKs translate the Scene Contract into runnable client code. Keep them aligned with the canonical schema and runtime APIs at all times.

## Before You Start

1. Read the Scene Contract (`vaos-scene-contract`) changes that motivate your work.
2. Confirm the runtime / API version you are targeting and note any breaking changes.
3. Open an issue connecting the contract/runtime change to the SDK updates you plan to ship.

## Workflow

1. Branch from `main` using a descriptive name, e.g. `sdk/python-publish-scene`.
2. Update code + docs together:
   - `python/` for Python helpers and CLI scripts.
   - `javascript/` for Node/TypeScript utilities.
   - `examples/` for copy/paste payloads.
   - `tutorials/` for task-focused guides.
3. Run tests / linting:
   ```bash
   cd python && pytest && ruff check .
   cd ../javascript && npm test && npm run lint
   ```
4. Update README/tutorials with any new environment variables, commands, or flows.
5. Record compatibility guarantees (e.g., supported Scene Contract versions) in the README or module docstrings.
6. Open a PR referencing the originating issue and paste test results.
7. Request review from `@vaos-online/sdk-core`.

## Release Checklist

- [ ] Code is formatted and linted.
- [ ] Examples demonstrate the new feature.
- [ ] Tutorials mention the new workflow.
- [ ] README compatibility matrix updated if support ranges changed.
- [ ] Follow-up issues opened for docs/contract if needed.

## Questions

Discuss in `#vaos-sdk` or open a GitHub Discussion/Issue.
