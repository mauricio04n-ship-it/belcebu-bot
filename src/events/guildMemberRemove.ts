import { AuditLogEvent } from "discord.js";
import { checkAction, getAuditExecutor } from "../lib/antinuke.js";
import type { ClientEvents } from "discord.js";

export async function handleGuildMemberRemove(...[member]: ClientEvents["guildMemberRemove"]) {
  const guild = member.guild;
  const executorId = await getAuditExecutor(guild, AuditLogEvent.MemberKick, member.id);
  if (!executorId) return;
  if (executorId === guild.client.user?.id) return;
  if (executorId === member.id) return;

  await checkAction(
    guild,
    executorId,
    "kick",
    `Miembro expulsado: **${member.user?.tag ?? member.id}** (ID: ${member.id})`
  );
}
