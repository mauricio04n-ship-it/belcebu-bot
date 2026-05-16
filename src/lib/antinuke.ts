import {
  Guild,
  AuditLogEvent,
  PermissionFlagsBits,
  EmbedBuilder,
  TextChannel,
} from "discord.js";
import type { ActionType, Punishment } from "../types.js";
import { getGuildConfig, isWhitelisted } from "./storage.js";

const actionTracker = new Map<string, { type: ActionType; timestamp: number }[]>();

function getKey(guildId: string, userId: string) {
  return `${guildId}:${userId}`;
}

function trackAction(guildId: string, userId: string, type: ActionType): number {
  const config = getGuildConfig(guildId);
  const key = getKey(guildId, userId);
  const now = Date.now();
  const records = actionTracker.get(key) ?? [];

  const recent = records.filter((r) => now - r.timestamp < config.timeWindow);
  recent.push({ type, timestamp: now });
  actionTracker.set(key, recent);

  return recent.filter((r) => r.type === type).length;
}

function clearActions(guildId: string, userId: string) {
  actionTracker.delete(getKey(guildId, userId));
}

export async function sendLog(guild: Guild, embed: EmbedBuilder) {
  const config = getGuildConfig(guild.id);
  if (!config.logChannelId) return;
  try {
    const ch = await guild.channels.fetch(config.logChannelId);
    if (ch instanceof TextChannel) {
      await ch.send({ embeds: [embed] });
    }
  } catch {
  }
}

export async function punish(guild: Guild, targetId: string, reason: string, punishment: Punishment) {
  clearActions(guild.id, targetId);

  try {
    const member = await guild.members.fetch(targetId).catch(() => null);

    if (member) {
      if (!member.manageable) {
        const embed = new EmbedBuilder()
          .setColor(0xff6b00)
          .setTitle("⚠️ Anti-Nuke — Sin permisos suficientes")
          .setDescription(`No pude castigar a <@${targetId}> (tiene roles más altos que yo).`)
          .setTimestamp();
        await sendLog(guild, embed);
        return;
      }

      if (punishment === "strip") {
        const roles = member.roles.cache.filter((r) => r.id !== guild.id && r.editable);
        await member.roles.remove(roles, reason);
      } else if (punishment === "kick") {
        await member.kick(reason);
      } else {
        await guild.members.ban(targetId, { reason, deleteMessageSeconds: 0 });
      }
    } else {
      if (punishment === "ban") {
        await guild.members.ban(targetId, { reason, deleteMessageSeconds: 0 });
      }
    }

    const actionLabels: Record<string, string> = {
      ban: "baneado",
      kick: "expulsado",
      strip: "despojado de roles",
    };

    const embed = new EmbedBuilder()
      .setColor(0xff0000)
      .setTitle("🛡️ Anti-Nuke — Amenaza neutralizada")
      .addFields(
        { name: "Usuario", value: `<@${targetId}> (${targetId})`, inline: true },
        { name: "Acción", value: actionLabels[punishment] ?? punishment, inline: true },
        { name: "Razón", value: reason }
      )
      .setTimestamp();
    await sendLog(guild, embed);
  } catch (err) {
    console.error(`[antinuke] Error al castigar ${targetId}:`, err);
  }
}

export async function checkAction(
  guild: Guild,
  executorId: string,
  type: ActionType,
  description: string
) {
  const config = getGuildConfig(guild.id);
  if (!config.enabled) return;
  if (isWhitelisted(guild.id, executorId)) return;
  if (guild.ownerId === executorId) return;

  const punishment = config.punishments?.[type] ?? config.punishment ?? "ban";

  if (type === "botAdd") {
    const embed = new EmbedBuilder()
      .setColor(0xff9900)
      .setTitle("🤖 Bot añadido al servidor")
      .setDescription(description)
      .addFields({ name: "Responsable", value: `<@${executorId}> (${executorId})` })
      .setTimestamp();
    await sendLog(guild, embed);
    await punish(guild, executorId, "Anti-Nuke: añadió un bot sin autorización", punishment);
    return;
  }

  const count = trackAction(guild.id, executorId, type);
  const threshold = config.thresholds[type as keyof typeof config.thresholds] ?? 1;

  const warnEmbed = new EmbedBuilder()
    .setColor(0xffcc00)
    .setTitle("⚠️ Anti-Nuke — Actividad sospechosa")
    .setDescription(description)
    .addFields(
      { name: "Responsable", value: `<@${executorId}> (${executorId})`, inline: true },
      { name: "Contador", value: `${count}/${threshold}`, inline: true }
    )
    .setTimestamp();
  await sendLog(guild, warnEmbed);

  if (count >= threshold) {
    await punish(
      guild,
      executorId,
      `Anti-Nuke: acción no autorizada de tipo "${type}" (${count}/${threshold})`,
      punishment
    );
  }
}

export async function getAuditExecutor(
  guild: Guild,
  event: AuditLogEvent,
  targetId?: string
): Promise<string | null> {
  if (!guild.members.me?.permissions.has(PermissionFlagsBits.ViewAuditLog)) return null;
  try {
    const logs = await guild.fetchAuditLogs({ type: event, limit: 5 });
    const entry = logs.entries.find((e) => {
      if (targetId && e.target && "id" in e.target) {
        return e.target.id === targetId;
      }
      return true;
    });
    if (!entry) return null;
    const age = Date.now() - entry.createdTimestamp;
    if (age > 5000) return null;
    return entry.executor?.id ?? null;
  } catch {
    return null;
  }
}
