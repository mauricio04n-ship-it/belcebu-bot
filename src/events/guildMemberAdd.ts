import { AuditLogEvent } from "discord.js";
import { checkAction, getAuditExecutor } from "../lib/antinuke.js";
import type { ClientEvents } from "discord.js";

export async function handleGuildMemberAdd(...[member]: ClientEvents["guildMemberAdd"]) {
  if (!member.user.bot) return;
  const guild = member.guild;

  const executorId = await getAuditExecutor(guild, AuditLogEvent.BotAdd, member.id);
  if (!executorId) return;
  if (executorId === guild.ownerId) return;

  await checkAction(
    guild,
    executorId,
    "botAdd",
    `Bot añadido al servidor: **${member.user.tag}** (ID: ${member.id})`
  );
}
