import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";
import { getGuildConfig, getWhitelist } from "../lib/storage.js";

export const data = new SlashCommandBuilder()
  .setName("config")
  .setDescription("Ver toda la configuración del bot (solo el dueño del bot)")
  .setDefaultMemberPermissions(null);

const BOT_OWNER_ID = "332964296755773440";

const PUNISH_LABELS: Record<string, string> = {
  ban: "🔨 Banear",
  kick: "👢 Expulsar",
  strip: "🎭 Quitar roles",
};

export async function execute(interaction: ChatInputCommandInteraction) {
  await interaction.deferReply({ ephemeral: true });

  if (interaction.user.id !== BOT_OWNER_ID) {
    await interaction.editReply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xff0000)
          .setTitle("⛔ Acceso denegado")
          .setDescription("Este comando solo puede usarlo el dueño del bot.")
          .setTimestamp(),
      ],
    });
    return;
  }

  if (!interaction.guild) {
    await interaction.editReply({ content: "Usa este comando dentro de un servidor." });
    return;
  }

  const guild = interaction.guild;
  const config = getGuildConfig(guild.id);
  const whitelist = getWhitelist(guild.id);
  const p = config.punishments ?? {};

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle(`⚙️ Configuración completa — ${guild.name}`)
    .setThumbnail(guild.iconURL())
    .addFields(
      {
        name: "🛡️ Anti-Nuke",
        value: [
          `• Estado: ${config.enabled ? "✅ Activo" : "⛔ Inactivo"}`,
          `• Ventana de tiempo: ${config.timeWindow / 1000}s`,
        ].join("\n"),
        inline: false,
      },
      {
        name: "⚡ Límite y castigo por acción",
        value: [
          `• Canales eliminados: límite **${config.thresholds.channelDelete}** → ${PUNISH_LABELS[p.channelDelete ?? "ban"]}`,
          `• Roles eliminados: límite **${config.thresholds.roleDelete}** → ${PUNISH_LABELS[p.roleDelete ?? "ban"]}`,
          `• Expulsiones: límite **${config.thresholds.kick}** → ${PUNISH_LABELS[p.kick ?? "ban"]}`,
          `• Baneos: límite **${config.thresholds.ban}** → ${PUNISH_LABELS[p.ban ?? "ban"]}`,
          `• Webhooks creados: límite **${config.thresholds.webhookCreate}** → ${PUNISH_LABELS[p.webhookCreate ?? "ban"]}`,
          `• Añadir bots: instantáneo → ${PUNISH_LABELS[p.botAdd ?? "ban"]}`,
          `• @everyone/@here: límite **${config.thresholds.everyoneMention ?? 1}** → ${PUNISH_LABELS[p.everyoneMention ?? "strip"]}`,
        ].join("\n"),
        inline: false,
      },
      {
        name: "📋 Canal de logs",
        value: config.logChannelId ? `<#${config.logChannelId}>` : "No configurado",
        inline: true,
      },
      {
        name: "🔊 Canal AFK de voz",
        value: config.afkVoiceChannelId ? `<#${config.afkVoiceChannelId}>` : "No configurado",
        inline: true,
      },
      {
        name: `✅ Whitelist (${whitelist.length} usuario${whitelist.length !== 1 ? "s" : ""})`,
        value:
          whitelist.length === 0
            ? "Ninguno"
            : whitelist.map((id) => `<@${id}>`).join(", "),
        inline: false,
      },
      {
        name: "🏠 Servidor",
        value: [
          `• ID: \`${guild.id}\``,
          `• Miembros: ${guild.memberCount}`,
          `• Dueño: <@${guild.ownerId}>`,
        ].join("\n"),
        inline: false,
      }
    )
    .setFooter({ text: `Solicitado por ${interaction.user.tag}` })
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
}
