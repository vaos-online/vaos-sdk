#!/usr/bin/env node
import { readFile } from "node:fs/promises";

const apiBase = process.env.VAOS_API_BASE || "https://example.vaos.online/runtime"; // illustrative placeholder
const token = process.env.VAOS_API_TOKEN;

function buildHeaders() {
  const headers = { "Content-Type": "application/json", Accept: "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

async function request(path, options = {}) {
  const response = await fetch(`${apiBase}${path}`, {
    ...options,
    headers: { ...buildHeaders(), ...(options.headers || {}) },
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`HTTP ${response.status}: ${body}`);
  }
  return response.json();
}

async function listCameras() {
  const data = await request("/cameras");
  console.log(JSON.stringify(data, null, 2));
}

async function latestScene(cameraId) {
  const data = await request(`/cameras/${cameraId}/scene`);
  console.log(JSON.stringify(data, null, 2));
}

async function triggerValidation(scenePath) {
  const scene = JSON.parse(await readFile(scenePath, "utf-8"));
  const data = await request("/validation/run", {
    method: "POST",
    body: JSON.stringify({ scene }),
  });
  console.log(JSON.stringify(data, null, 2));
}

async function main() {
  const [, , command, arg] = process.argv;
  if (!command || command === "help") {
    console.log("Commands: list-cameras | latest-scene <cameraId> | validate <scenePath>");
    process.exit(command ? 0 : 1);
  }

  if (command === "list-cameras") return listCameras();
  if (command === "latest-scene") {
    if (!arg) throw new Error("latest-scene requires <cameraId>");
    return latestScene(arg);
  }
  if (command === "validate") {
    if (!arg) throw new Error("validate requires <scenePath>");
    return triggerValidation(arg);
  }

  throw new Error(`Unknown command: ${command}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
