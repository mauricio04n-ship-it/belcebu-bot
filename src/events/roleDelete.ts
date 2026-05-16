import { AuditLogEvent } from "discord.js";
import { checkAction, getAuditExecutor } from "../lib/antinuke.js";
import type { ClientEvents } from "discord.js";

export async function handleRoleDelete(...[role]: ClientEvents["roleDelete"]) {
  const guild = role.guild;
  const executorId = await getAuditExecutor(guild, AuditLogEvent.RoleDelete, role.id);
  if (!executorId) return;

  await checkAction(
    guild,
    executorId,
    "roleDelete",
    `Rol eliminado: **${role.name}** (ID: ${role.id})`
  );
}
