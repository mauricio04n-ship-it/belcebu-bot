import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
  EmbedBuilder,
} from "discord.js";
import {
  getWhitelist,
  addToWhitelist,
  removeFromWhitelist,
} from "../lib/storage.js";

export const data = new SlashCommandBuilder()
  .setName("whitelist")
  .setDescription("Gestionar la whitelist del Anti-Nuke")
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
  .addSubcommand((sub) =>
    sub
      .setName("add")
      .setDescription("Añadir un usuario a la whitelist")
      .addUserOption((opt) =>
        opt.setName("usuario").setDescription("Usuario a añadir").setRequired(true)
      )
  )
  .addSubcommand((sub) =>
    sub
      .setName("remove")
      .setDescription("Eliminar un usuario de la whitelist")
      .addUserOption((opt) =>
        opt.setName("usuario").setDescription("Usuario a eliminar").setRequired(true)
      )
  )
  .addSubcommand((sub) =>
    sub.setName("list").setDescription("Ver la whitelist actual")
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!interaction.guild) {
    await interaction.reply({ content: "Solo disponible en servidores.", ephemeral: true });
    return;
  }

  const sub = interaction.options.getSubcommand();
  const guildId = interaction.guild.id;

  if (sub === "add") {
    const user = interaction.options.getUser("usuario", true);
    const added = addToWhitelist(guildId, user.id);
    const embed = new EmbedBuilder()
      .setColor(added ? 0x00cc66 : 0xffcc00)
      .setTitle(added ? "✅ Usuario añadido a la whitelist" : "⚠️ Ya estaba en la whitelist")
      .setDescription(`<@${user.id}> (${user.tag})`)
      .setTimestamp();
    await interaction.reply({ embeds: [embed], ephemeral: true });
  } else if (sub === "remove") {
    const user = interaction.options.getUser("usuario", true);
    const removed = removeFromWhitelist(guildId, user.id);
    const embed = new EmbedBuilder()
      .setColor(removed ? 0xff4444 : 0xffcc00)
      .setTitle(removed ? "✅ Usuario eliminado de la whitelist" : "⚠️ No estaba en la whitelist")
      .setDescription(`<@${user.id}> (${user.tag})`)
      .setTimestamp();
    await interaction.reply({ embeds: [embed], ephemeral: true });
  } else if (sub === "list") {
    const list = getWhitelist(guildId);
    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle("🛡️ Whitelist del Anti-Nuke")
      .setDescription(
        list.length === 0
          ? "No hay usuarios en la whitelist."
          : list.map((id) => `<@${id}> (${id})`).join("\n")
      )
      .setFooter({ text: `${list.length} usuario(s) en la whitelist` })
      .setTimestamp();
    await interaction.reply({ embeds: [embed], ephemeral: true });
  }
}
