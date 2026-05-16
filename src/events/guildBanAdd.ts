import { AuditLogEvent } from "discord.js";
import { checkAction, getAuditExecutor } from "../lib/antinuke.js";
import type { ClientEvents } from "discord.js";

export async function handleGuildBanAdd(...[ban]: ClientEvents["guildBanAdd"]) {
  const guild = ban.guild;
  const executorId = await getAuditExecutor(guild, AuditLogEvent.MemberBanAdd, ban.user.id);
  if (!executorId) return;
  if (executorId === ban.guild.client.user?.id) return;

  await checkAction(
    guild,
    executorId,
    "ban",
    `Usuario baneado: **${ban.user.tag}** (ID: ${ban.user.id})`
  );
}
