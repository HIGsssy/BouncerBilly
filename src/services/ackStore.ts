import * as fs from "fs";
import { Acknowledgment } from "../types";
import { dataPath } from "../utils/dataDir";
import { logger } from "../utils/logger";

const ACKS_PATH = dataPath("acks.json");

let acks: Acknowledgment[] = [];

export function loadAcks(): void {
  if (fs.existsSync(ACKS_PATH)) {
    try {
      const raw = fs.readFileSync(ACKS_PATH, "utf-8");
      acks = JSON.parse(raw);
      logger.info(`Loaded ${acks.length} acknowledgment record(s)`);
    } catch {
      logger.warn("Failed to parse acks.json, starting with empty log");
      acks = [];
    }
  } else {
    acks = [];
    logger.info("No existing acks.json found, starting fresh");
  }
}

function saveAcks(): void {
  fs.writeFileSync(ACKS_PATH, JSON.stringify(acks, null, 2), "utf-8");
}

export function record(
  gateKey: string,
  userId: string,
  version?: number
): void {
  const entry: Acknowledgment = {
    gateKey,
    userId,
    timestamp: new Date().toISOString(),
    version,
  };
  acks.push(entry);
  saveAcks();
  logger.info(
    `Recorded acknowledgment: user=${userId} gate=${gateKey}${version !== undefined ? ` version=${version}` : ""}`
  );
}

export function hasAcknowledged(gateKey: string, userId: string): boolean {
  return acks.some((a) => a.gateKey === gateKey && a.userId === userId);
}
