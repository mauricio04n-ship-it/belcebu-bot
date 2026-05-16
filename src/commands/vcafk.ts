import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
  EmbedBuilder,
  ChannelType,
} from "discord.js";
import { getGuildConfig } from "../lib/storage.js";
import { setAfkChannel } from "../lib/voiceManager.js";

export const data = new SlashCommandBuilder()
  .setName("vcafk")
  .setDescription("Mantener el bot conectado en un canal de voz permanentemente")
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
  .addSubcommand((sub) =>
    sub
      .setName("set")
      .setDescription("Establecer el canal de voz AFK")
      .addChannelOption((opt) =>
        opt
          .setName("canal")
          .setDescription("Canal de voz donde el bot permanecerá conectado")
          .addChannelTypes(ChannelType.GuildVoice)
          .setRequired(true)
      )
  )
  .addSubcommand((sub) =>
    sub.setName("leave").setDescription("Desconectar el bot del canal de voz AFK")
  )
  .addSubcommand((sub) =>
    sub.setName("status").setDescription("Ver el estado actual del canal AFK")
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!interaction.guild) {
    await interaction.reply({ content: "Solo disponible en servidores.", ephemeral: true });
    return;
  }

  const sub = interaction.options.getSubcommand();
  const guild = interaction.guild;

  if (sub === "set") {
    const channel = interaction.options.getChannel("canal", true);
    await interaction.deferReply({ ephemeral: true });

    const joined = await setAfkChannel(guild, channel.id);
    if (joined) {
      await interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x00cc66)
            .setTitle("🔊 Canal AFK configurado")
            .setDescription(`El bot se mantendrá conectado en <#${channel.id}> permanentemente.`)
            .addFields({
              name: "💡 Info",
              value: "Si el bot es desconectado, volverá a unirse automáticamente en 5 segundos.",
            })
            .setTimestamp(),
        ],
      });
    } else {
      await interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xff4444)
            .setTitle("❌ Error al unirse al canal")
            .setDescription("No pude conectarme al canal. Verifica que el bot tenga permisos para unirse.")
            .setTimestamp(),
        ],
      });
    }
  } else if (sub === "leave") {
    await setAfkChannel(guild, null);
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xffcc00)
          .setTitle("🔇 Bot desconectado del canal AFK")
          .setDescription("El bot ya no se reconectará automáticamente a ningún canal de voz.")
          .setTimestamp(),
      ],
      ephemeral: true,
    });
  } else if (sub === "status") {
    const config = getGuildConfig(guild.id);
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(config.afkVoiceChannelId ? 0x00cc66 : 0x888888)
          .setTitle("🔊 Estado del canal AFK")
          .setDescription(
            config.afkVoiceChannelId
              ? `Canal configurado: <#${config.afkVoiceChannelId}>\nEstado: **Activo** (reconexión automática habilitada)`
              : "No hay canal AFK configurado."
          )
          .setTimestamp(),
      ],
      ephemeral: true,
    });
  }
}
