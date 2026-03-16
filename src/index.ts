import "dotenv/config";
import { Client, GatewayIntentBits } from "discord.js";
import { loadConfig } from "./config";
import { loadAcks } from "./services/ackStore";
import { loadMessageMap } from "./services/gateService";
import { registerReadyHandler } from "./events/ready";
import { registerInteractionHandler } from "./events/interactionCreate";
import { logger } from "./utils/logger";

const token = process.env.BOT_TOKEN;
if (!token) {
  logger.error("BOT_TOKEN is not set. Create a .env file based on .env.example.");
  process.exit(1);
}

const guildId = process.env.GUILD_ID;
if (!guildId) {
  logger.error("GUILD_ID is not set. Create a .env file based on .env.example.");
  process.exit(1);
}

// Load configuration and persistent state
const config = loadConfig();
loadAcks();
loadMessageMap();

// Create client with required intents
const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
});

// Register event handlers
registerReadyHandler(client, config);
registerInteractionHandler(client, config);

// Login
client.login(token).catch((err) => {
  logger.error("Failed to log in. Check your BOT_TOKEN.", err);
  process.exit(1);
});
