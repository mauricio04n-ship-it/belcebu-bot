import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
  EmbedBuilder,
  ChannelType,
} from "discord.js";
import { updateGuildConfig, getGuildConfig } from "../lib/storage.js";

export const data = new SlashCommandBuilder()
  .setName("logs")
  .setDescription("Configurar el canal de logs de seguridad")
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
  .addSubcommand((sub) =>
    sub
      .setName("set")
      .setDescription("Establecer el canal de logs")
      .addChannelOption((opt) =>
        opt
          .setName("canal")
          .setDescription("Canal donde se enviarán los logs")
          .addChannelTypes(ChannelType.GuildText)
          .setRequired(true)
      )
  )
  .addSubcommand((sub) =>
    sub.setName("clear").setDescription("Desactivar los logs")
  )
  .addSubcommand((sub) =>
    sub.setName("status").setDescription("Ver el canal de logs actual")
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!interaction.guild) {
    await interaction.reply({ content: "Solo disponible en servidores.", ephemeral: true });
    return;
  }

  const sub = interaction.options.getSubcommand();
  const guildId = interaction.guild.id;

  if (sub === "set") {
    const channel = interaction.options.getChannel("canal", true);
    updateGuildConfig(guildId, { logChannelId: channel.id });
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0x00cc66)
          .setTitle("✅ Canal de logs configurado")
          .setDescription(`Los eventos de seguridad se enviarán a <#${channel.id}>`)
          .setTimestamp(),
      ],
      ephemeral: true,
    });
  } else if (sub === "clear") {
    updateGuildConfig(guildId, { logChannelId: null });
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xffcc00)
          .setTitle("✅ Canal de logs eliminado")
          .setDescription("Los logs de seguridad han sido desactivados.")
          .setTimestamp(),
      ],
      ephemeral: true,
    });
  } else if (sub === "status") {
    const config = getGuildConfig(guildId);
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0x5865f2)
          .setTitle("📋 Canal de logs")
          .setDescription(
            config.logChannelId
              ? `Canal actual: <#${config.logChannelId}>`
              : "No hay canal de logs configurado."
          )
          .setTimestamp(),
      ],
      ephemeral: true,
    });
  }
}
