import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
  EmbedBuilder,
} from "discord.js";
import { getGuildConfig, updateGuildConfig } from "../lib/storage.js";

const PUNISHMENT_CHOICES = [
  { name: "🔨 Banear", value: "ban" },
  { name: "👢 Expulsar", value: "kick" },
  { name: "🎭 Quitar roles", value: "strip" },
] as const;

const ACTION_CHOICES = [
  { name: "Eliminar canales", value: "channelDelete" },
  { name: "Eliminar roles", value: "roleDelete" },
  { name: "Expulsiones (kick)", value: "kick" },
  { name: "Baneos (ban)", value: "ban" },
  { name: "Crear webhooks", value: "webhookCreate" },
  { name: "Añadir bots", value: "botAdd" },
  { name: "@everyone / @here", value: "everyoneMention" },
] as const;

const ACTION_LABELS: Record<string, string> = {
  channelDelete: "Eliminar canales",
  roleDelete: "Eliminar roles",
  kick: "Expulsiones",
  ban: "Baneos",
  webhookCreate: "Crear webhooks",
  botAdd: "Añadir bots",
  everyoneMention: "@everyone / @here",
};

const PUNISH_LABELS: Record<string, string> = {
  ban: "🔨 Banear",
  kick: "👢 Expulsar",
  strip: "🎭 Quitar roles",
};

export const data = new SlashCommandBuilder()
  .setName("antinuke")
  .setDescription("Configurar el sistema Anti-Nuke")
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
  .addSubcommand((sub) =>
    sub.setName("enable").setDescription("Activar el Anti-Nuke")
  )
  .addSubcommand((sub) =>
    sub.setName("disable").setDescription("Desactivar el Anti-Nuke")
  )
  .addSubcommand((sub) =>
    sub.setName("status").setDescription("Ver la configuración actual")
  )
  .addSubcommand((sub) =>
    sub
      .setName("punishment")
      .setDescription("Cambiar el castigo para una acción específica (o todas a la vez)")
      .addStringOption((opt) =>
        opt
          .setName("accion")
          .setDescription("Acción a configurar (deja vacío para aplicar a todas)")
          .setRequired(true)
          .addChoices(
            { name: "⚡ Todas las acciones", value: "all" },
            ...ACTION_CHOICES
          )
      )
      .addStringOption((opt) =>
        opt
          .setName("tipo")
          .setDescription("Tipo de castigo")
          .setRequired(true)
          .addChoices(...PUNISHMENT_CHOICES)
      )
  )
  .addSubcommand((sub) =>
    sub
      .setName("threshold")
      .setDescription("Ajustar el límite de acciones antes del castigo")
      .addStringOption((opt) =>
        opt
          .setName("accion")
          .setDescription("Tipo de acción")
          .setRequired(true)
          .addChoices(
            { name: "Eliminar canales", value: "channelDelete" },
            { name: "Eliminar roles", value: "roleDelete" },
            { name: "Expulsiones", value: "kick" },
            { name: "Baneos", value: "ban" },
            { name: "Crear webhooks", value: "webhookCreate" },
            { name: "@everyone / @here", value: "everyoneMention" }
          )
      )
      .addIntegerOption((opt) =>
        opt
          .setName("limite")
          .setDescription("Número de acciones antes del castigo (1-10)")
          .setRequired(true)
          .setMinValue(1)
          .setMaxValue(10)
      )
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!interaction.guild) {
    await interaction.reply({ content: "Solo disponible en servidores.", ephemeral: true });
    return;
  }

  const sub = interaction.options.getSubcommand();
  const guildId = interaction.guild.id;
  const config = getGuildConfig(guildId);

  if (sub === "enable") {
    updateGuildConfig(guildId, { enabled: true });
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0x00cc66)
          .setTitle("✅ Anti-Nuke activado")
          .setDescription("El sistema de protección está activo.")
          .setTimestamp(),
      ],
      ephemeral: true,
    });
  } else if (sub === "disable") {
    updateGuildConfig(guildId, { enabled: false });
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xff4444)
          .setTitle("⛔ Anti-Nuke desactivado")
          .setDescription("El sistema de protección está inactivo.")
          .setTimestamp(),
      ],
      ephemeral: true,
    });
  } else if (sub === "status") {
    const p = config.punishments ?? {};
    const embed = new EmbedBuilder()
      .setColor(config.enabled ? 0x00cc66 : 0xff4444)
      .setTitle("🛡️ Estado del Anti-Nuke")
      .addFields(
        { name: "Estado", value: config.enabled ? "✅ Activo" : "⛔ Inactivo", inline: true },
        { name: "Ventana de tiempo", value: `${config.timeWindow / 1000}s`, inline: true },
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
        },
        {
          name: "Canal de logs",
          value: config.logChannelId ? `<#${config.logChannelId}>` : "No configurado",
          inline: true,
        }
      )
      .setTimestamp();
    await interaction.reply({ embeds: [embed], ephemeral: true });
  } else if (sub === "punishment") {
    const accion = interaction.options.getString("accion", true);
    const tipo = interaction.options.getString("tipo", true) as "ban" | "kick" | "strip";
    const currentPunishments = config.punishments ?? {};

    if (accion === "all") {
      const allPunishments = {
        channelDelete: tipo,
        roleDelete: tipo,
        kick: tipo,
        ban: tipo,
        webhookCreate: tipo,
        botAdd: tipo,
      };
      updateGuildConfig(guildId, { punishment: tipo, punishments: allPunishments });
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x5865f2)
            .setTitle("✅ Castigo actualizado para todas las acciones")
            .setDescription(`Todas las acciones → **${PUNISH_LABELS[tipo]}**`)
            .setTimestamp(),
        ],
        ephemeral: true,
      });
    } else {
      updateGuildConfig(guildId, {
        punishments: { ...currentPunishments, [accion]: tipo },
      });
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x5865f2)
            .setTitle("✅ Castigo actualizado")
            .setDescription(`**${ACTION_LABELS[accion] ?? accion}** → ${PUNISH_LABELS[tipo]}`)
            .setTimestamp(),
        ],
        ephemeral: true,
      });
    }
  } else if (sub === "threshold") {
    const accion = interaction.options.getString("accion", true);
    const limite = interaction.options.getInteger("limite", true);
    updateGuildConfig(guildId, {
      thresholds: { ...config.thresholds, [accion]: limite },
    });
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0x5865f2)
          .setTitle("✅ Límite actualizado")
          .setDescription(`**${ACTION_LABELS[accion] ?? accion}**: ${limite} acción(es) antes del castigo`)
          .setTimestamp(),
      ],
      ephemeral: true,
    });
  }
}
