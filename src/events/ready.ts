import { Client } from "discord.js";
import { GateConfig } from "../types";
import { refreshGateMessage } from "../services/gateService";
import { logger } from "../utils/logger";

export function registerReadyHandler(client: Client, config: GateConfig): void {
  client.once("ready", async (readyClient) => {
    logger.info(`Logged in as ${readyClient.user.tag}`);

    for (const gate of config.gates) {
      await refreshGateMessage(readyClient, gate);
    }

    logger.info("All gate messages refreshed. Bouncer Billy is on duty.");
  });
}
