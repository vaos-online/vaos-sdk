"""Minimal webhook receiver for VAOS Scene Contracts.

Usage:
    python receive_scene.py --port 8080

Configure your VAOS runtime to POST Scene Contracts to:
    http://<your-host>:<port>/scene
"""

from __future__ import annotations

import argparse
import json
import os
from http.server import BaseHTTPRequestHandler, HTTPServer
from typing import Tuple

DEFAULT_PORT = int(os.getenv("VAOS_RECEIVER_PORT", "8080"))


class SceneHandler(BaseHTTPRequestHandler):
    def _set_headers(self, status: int = 200) -> None:
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.end_headers()

    def do_POST(self) -> None:  # noqa: N802 (BaseHTTPRequestHandler signature)
        if self.path != "/scene":
            self._set_headers(404)
            self.wfile.write(b"{\"error\": \"path not found\"}")
            return

        content_length = int(self.headers.get("Content-Length", "0"))
        payload = self.rfile.read(content_length)
        try:
            scene = json.loads(payload)
            scenario = scene.get("scenario") or scene.get("camera_id")
            print(f"📥 Received scene: {scenario}")
        except json.JSONDecodeError:
            self._set_headers(400)
            self.wfile.write(b"{\"error\": \"invalid json\"}")
            return

        self._set_headers(200)
        self.wfile.write(b"{\"status\": \"ok\"}")

    def log_message(self, format: str, *args: Tuple[str, ...]) -> None:  # noqa: A003
        # Make the output cleaner by suppressing default logging.
        return


def main() -> None:
    parser = argparse.ArgumentParser(description="Receive VAOS Scene Contracts via webhook")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT, help="Port to listen on")
    args = parser.parse_args()

    server = HTTPServer(("0.0.0.0", args.port), SceneHandler)
    print(f"Listening for Scene Contracts on http://0.0.0.0:{args.port}/scene")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("Shutting down receiver...")
        server.server_close()


if __name__ == "__main__":
    main()
