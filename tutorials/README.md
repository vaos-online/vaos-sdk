# VAOS SDK Tutorials

## 1. Publish & Validate a Scene
1. Edit `examples/retail-queue.json` or craft a new Scene Contract payload.
2. Validate locally:
   ```bash
   python/python_validate_scene.py examples/retail-queue.json
   ```
3. Publish to a runtime endpoint:
   ```bash
   VAOS_API_TOKEN=your-token \
   python/publish_scene.py --scene examples/retail-queue.json
   ```
4. Inspect the runtime response for status codes and decision metadata.

## 2. Subscribe & React
1. Start the webhook receiver:
   ```bash
   python/receive_scene.py --port 8080
   ```
2. Configure your runtime to POST to `http://<host>:8080/scene`.
3. Confirm scenes appear in your terminal, then trigger automation logic from the handler.

## 3. Runtime API Walkthrough
1. List cameras:
   ```bash
   VAOS_API_TOKEN=your-token python/runtime_client.py list-cameras
   ```
2. Fetch the latest scene:
   ```bash
   python/runtime_client.py latest-scene --camera-id demo-frontdoor
   ```
3. Submit a validation job:
   ```bash
   python/runtime_client.py validate examples/retail-queue.json
   ```

Each tutorial stays vendor-neutral and relies on the public Scene Contract schema hosted at `https://www.vaos.online/schemas/scene.schema.json`.
