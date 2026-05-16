import { AuditLogEvent, DMChannel } from "discord.js";
import { checkAction, getAuditExecutor } from "../lib/antinuke.js";
import type { ClientEvents } from "discord.js";

export async function handleChannelDelete(...[channel]: ClientEvents["channelDelete"]) {
  if (channel instanceof DMChannel || !channel.guild) return;

  const guild = channel.guild;
  const executorId = await getAuditExecutor(guild, AuditLogEvent.ChannelDelete, channel.id);
  if (!executorId) return;

  await checkAction(
    guild,
    executorId,
    "channelDelete",
    `Canal eliminado: **${channel.name}** (ID: ${channel.id})`
  );
}
