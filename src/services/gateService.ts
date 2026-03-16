import * as fs from "fs";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonInteraction,
  ButtonStyle,
  Client,
  EmbedBuilder,
  GuildMember,
  TextChannel,
} from "discord.js";
import { Gate, GateMessageMap } from "../types";
import { record } from "./ackStore";
import { dataPath } from "../utils/dataDir";
import { logger } from "../utils/logger";

const MESSAGE_MAP_PATH = dataPath("gate-messages.json");

let messageMap: GateMessageMap = {};

export function loadMessageMap(): void {
  if (fs.existsSync(MESSAGE_MAP_PATH)) {
    try {
      const raw = fs.readFileSync(MESSAGE_MAP_PATH, "utf-8");
      messageMap = JSON.parse(raw);
      logger.info(`Loaded message map with ${Object.keys(messageMap).length} entry(ies)`);
    } catch {
      logger.warn("Failed to parse gate-messages.json, starting fresh");
      messageMap = {};
    }
  }
}

function saveMessageMap(): void {
  fs.writeFileSync(MESSAGE_MAP_PATH, JSON.stringify(messageMap, null, 2), "utf-8");
}

function buildEmbed(gate: Gate): EmbedBuilder {
  return new EmbedBuilder()
    .setTitle(gate.disclaimerTitle)
    .setDescription(gate.disclaimerText)
    .setColor(0x5865f2) // Discord blurple
    .setFooter({ text: `Gate: ${gate.key}${gate.version ? ` • v${gate.version}` : ""}` });
}

function buildButton(gate: Gate): ActionRowBuilder<ButtonBuilder> {
  const button = new ButtonBuilder()
    .setCustomId(`gate_accept:${gate.key}`)
    .setLabel(gate.buttonText)
    .setStyle(ButtonStyle.Primary);

  return new ActionRowBuilder<ButtonBuilder>().addComponents(button);
}

export async function refreshGateMessage(
  client: Client,
  gate: Gate
): Promise<void> {
  const channel = await client.channels.fetch(gate.displayChannelId).catch(() => null);

  if (!channel || !(channel instanceof TextChannel)) {
    logger.error(
      `Gate "${gate.key}": could not find text channel ${gate.displayChannelId}`
    );
    return;
  }

  const embed = buildEmbed(gate);
  const row = buildButton(gate);

  const existingMessageId = messageMap[gate.key];

  if (existingMessageId) {
    try {
      const existing = await channel.messages.fetch(existingMessageId);
      await existing.edit({ embeds: [embed], components: [row] });
      logger.info(`Gate "${gate.key}": updated existing message ${existingMessageId}`);
      return;
    } catch {
      logger.warn(
        `Gate "${gate.key}": could not edit message ${existingMessageId}, posting new one`
      );
    }
  }

  try {
    const msg = await channel.send({ embeds: [embed], components: [row] });
    messageMap[gate.key] = msg.id;
    saveMessageMap();
    logger.info(`Gate "${gate.key}": posted new message ${msg.id} in #${channel.name}`);
  } catch (err) {
    logger.error(`Gate "${gate.key}": failed to post message`, err);
  }
}

export async function handleAccept(
  interaction: ButtonInteraction,
  gate: Gate
): Promise<void> {
  const member = interaction.member as GuildMember;

  if (!member) {
    await interaction.reply({
      content: "Could not resolve your server membership. Please try again.",
      ephemeral: true,
    });
    return;
  }

  if (member.roles.cache.has(gate.roleId)) {
    await interaction.reply({
      content: `You already have access to **${gate.label}**.`,
      ephemeral: true,
    });
    return;
  }

  try {
    await member.roles.add(gate.roleId);
  } catch (err) {
    logger.error(`Failed to grant role ${gate.roleId} to ${member.user.tag}`, err);
    await interaction.reply({
      content:
        "Something went wrong granting your access. The bot may not have the correct permissions. Please contact a server admin.",
      ephemeral: true,
    });
    return;
  }

  record(gate.key, member.id, gate.version);

  await interaction.reply({
    content: `Access granted! You now have access to **${gate.label}**.`,
    ephemeral: true,
  });

  logger.info(
    `Granted "${gate.key}" access to ${member.user.tag} (${member.id})`
  );
}
