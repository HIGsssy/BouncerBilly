import { Client, Interaction } from "discord.js";
import { GateConfig } from "../types";
import { handleAccept } from "../services/gateService";
import { logger } from "../utils/logger";

const BUTTON_PREFIX = "gate_accept:";

export function registerInteractionHandler(
  client: Client,
  config: GateConfig
): void {
  client.on("interactionCreate", async (interaction: Interaction) => {
    if (!interaction.isButton()) return;

    const customId = interaction.customId;
    if (!customId.startsWith(BUTTON_PREFIX)) return;

    const gateKey = customId.slice(BUTTON_PREFIX.length);
    const gate = config.gates.find((g) => g.key === gateKey);

    if (!gate) {
      logger.warn(`Received button click for unknown gate key: "${gateKey}"`);
      await interaction.reply({
        content: "This disclaimer is no longer configured. Please contact a server admin.",
        ephemeral: true,
      });
      return;
    }

    await handleAccept(interaction, gate);
  });
}
