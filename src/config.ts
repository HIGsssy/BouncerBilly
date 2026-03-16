import * as fs from "fs";
import * as path from "path";
import { Gate, GateConfig } from "./types";
import { logger } from "./utils/logger";

const CONFIG_PATH = path.resolve(process.cwd(), "gates.json");

/**
 * Resolve a value that may be an env var reference.
 * If the value starts with "$", look it up in process.env.
 */
function resolveEnvVar(value: string, fieldName: string, gateKey: string): string {
  if (!value.startsWith("$")) return value;
  const envName = value.slice(1);
  const resolved = process.env[envName];
  if (!resolved) {
    throw new Error(
      `Gate "${gateKey}": field "${fieldName}" references env var "${envName}" which is not set`
    );
  }
  return resolved;
}

const REQUIRED_GATE_FIELDS: (keyof Gate)[] = [
  "key",
  "label",
  "roleId",
  "displayChannelId",
  "buttonText",
  "disclaimerTitle",
  "disclaimerText",
];

function validateGate(gate: Record<string, unknown>, index: number): Gate {
  for (const field of REQUIRED_GATE_FIELDS) {
    if (typeof gate[field] !== "string" || (gate[field] as string).trim() === "") {
      throw new Error(
        `Gate at index ${index} is missing or has empty required field: "${field}"`
      );
    }
  }

  const keys = new Set<string>();
  const key = gate["key"] as string;
  if (keys.has(key)) {
    throw new Error(`Duplicate gate key: "${key}"`);
  }
  keys.add(key);

  if (gate["version"] !== undefined && typeof gate["version"] !== "number") {
    throw new Error(
      `Gate "${key}" has invalid version (expected number, got ${typeof gate["version"]})`
    );
  }
  // Resolve env var references in ID fields
  gate["roleId"] = resolveEnvVar(gate["roleId"] as string, "roleId", key);
  gate["displayChannelId"] = resolveEnvVar(
    gate["displayChannelId"] as string,
    "displayChannelId",
    key
  );
  return gate as unknown as Gate;
}

export function loadConfig(): GateConfig {
  if (!fs.existsSync(CONFIG_PATH)) {
    throw new Error(`Config file not found: ${CONFIG_PATH}`);
  }

  const raw = fs.readFileSync(CONFIG_PATH, "utf-8");
  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`Failed to parse gates.json: invalid JSON`);
  }

  const obj = parsed as Record<string, unknown>;

  if (!Array.isArray(obj.gates)) {
    throw new Error(`gates.json must contain a "gates" array`);
  }

  // Validate uniqueness across all gates
  const seenKeys = new Set<string>();
  const gates: Gate[] = obj.gates.map(
    (g: Record<string, unknown>, i: number) => {
      const gate = validateGate(g, i);
      if (seenKeys.has(gate.key)) {
        throw new Error(`Duplicate gate key: "${gate.key}"`);
      }
      seenKeys.add(gate.key);
      return gate;
    }
  );

  logger.info(`Loaded ${gates.length} gate(s) from config`);
  return { gates };
}
