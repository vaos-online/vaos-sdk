#!/usr/bin/env node
import fs from "node:fs";
import Ajv from "ajv";

const schemaUrl = process.env.VAOS_SCHEMA_URL || "https://www.vaos.online/schemas/scene.schema.json";
const scenePath = process.argv[2];

if (!scenePath) {
  console.error("Usage: node validateScene.mjs <scene-json>");
  process.exit(1);
}

async function fetchSchema(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch schema: ${response.status}`);
  }
  return response.json();
}

async function main() {
  const schema = await fetchSchema(schemaUrl);
  const ajv = new Ajv({ strict: false });
  const validate = ajv.compile(schema);

  const scene = JSON.parse(fs.readFileSync(scenePath, "utf-8"));
  const valid = validate(scene);
  if (valid) {
    console.log(`✔ ${scenePath} validates against ${schemaUrl}`);
    return;
  }

  console.error(`✖ ${scenePath} failed validation:`);
  for (const err of validate.errors || []) {
    console.error(` - ${err.instancePath || "/"}: ${err.message}`);
  }
  process.exit(1);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
