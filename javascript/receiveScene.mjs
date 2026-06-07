#!/usr/bin/env node
import WebSocket from "ws";

const streamUrl = process.env.VAOS_STREAM_URL || "wss://example.vaos.online/runtime/streams/scenes"; // illustrative placeholder
const token = process.env.VAOS_API_TOKEN;

const headers = token ? { Authorization: `Bearer ${token}` } : undefined;

console.log(`Connecting to ${streamUrl} ...`);

const socket = new WebSocket(streamUrl, { headers });

socket.on("open", () => console.log("🔌 Stream established."));
socket.on("message", (msg) => {
  try {
    const scene = JSON.parse(msg.toString());
    console.log(`📥 Scene from ${scene.camera_id} @ ${scene.ts}`);
  } catch (err) {
    console.error("Failed to parse incoming message", err);
  }
});

socket.on("close", () => console.log("Stream closed."));
socket.on("error", (err) => console.error("Stream error", err));
