import { ChatInputCommandInteraction, Collection } from "discord.js";
import type { ClientEvents } from "discord.js";

type Command = {
  data: { name: string };
  execute: (interaction: ChatInputCommandInteraction) => Promise<void>;
};

export function createInteractionHandler(commands: Collection<string, Command>) {
  return async function handleInteractionCreate(
    ...[interaction]: ClientEvents["interactionCreate"]
  ) {
    if (!interaction.isChatInputCommand()) return;

    const command = commands.get(interaction.commandName);
    if (!command) {
      await interaction.reply({ content: "Comando no encontrado.", ephemeral: true });
      return;
    }

    try {
      await command.execute(interaction);
    } catch (err) {
      console.error(`[bot] Error en comando ${interaction.commandName}:`, err);
      const msg = { content: "Ocurrió un error al ejecutar este comando.", ephemeral: true };
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(msg);
      } else {
        await interaction.reply(msg);
      }
    }
  };
}
