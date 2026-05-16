import { AuditLogEvent, DMChannel } from "discord.js";
import { checkAction, getAuditExecutor } from "../lib/antinuke.js";
import type { ClientEvents } from "discord.js";

export async function handleWebhookUpdate(...[channel]: ClientEvents["webhooksUpdate"]) {
  if (channel instanceof DMChannel || !("guild" in channel) || !channel.guild) return;

  const guild = channel.guild;
  const executorId = await getAuditExecutor(guild, AuditLogEvent.WebhookCreate);
  if (!executorId) return;
  if (executorId === guild.client.user?.id) return;

  await checkAction(
    guild,
    executorId,
    "webhookCreate",
    `Webhook creado en: **${channel.name}** (ID: ${channel.id})`
  );
}
