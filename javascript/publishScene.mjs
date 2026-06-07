#!/usr/bin/env node
import fs from "node:fs";

const runtimeUrl = process.env.VAOS_RUNTIME_URL || "https://example.vaos.online/runtime/scenes"; // illustrative placeholder
const token = process.env.VAOS_API_TOKEN;
const scenePath = process.argv[2] || new URL("../examples/retail-queue.json", import.meta.url);

function loadScene(path) {
  return JSON.parse(fs.readFileSync(path, "utf-8"));
}

async function publish() {
  const scene = loadScene(scenePath);
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const response = await fetch(runtimeUrl, {
    method: "POST",
    headers,
    body: JSON.stringify(scene),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Runtime responded with ${response.status}: ${body}`);
  }

  console.log(`✔ Published scene ${scene.scenario || scene.camera_id} to ${runtimeUrl}`);
}

publish().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
