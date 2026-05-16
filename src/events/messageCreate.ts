import type { ClientEvents } from "discord.js";
import { checkAction } from "../lib/antinuke.js";

export async function handleMessageCreate(...[message]: ClientEvents["messageCreate"]) {
  if (!message.guild || message.author.bot) return;
  if (!message.mentions.everyone) return;

  const type = message.content.includes("@here") ? "@here" : "@everyone";

  await checkAction(
    message.guild,
    message.author.id,
    "everyoneMention",
    `Mención masiva usada por <@${message.author.id}>: **${type}** en <#${message.channelId}>`
  );
}
