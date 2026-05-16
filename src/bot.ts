import {
  Client,
  Collection,
  GatewayIntentBits,
  Partials,
} from "discord.js";
import { handleReady } from "./events/ready.js";
import { handleChannelDelete } from "./events/channelDelete.js";
import { handleRoleDelete } from "./events/roleDelete.js";
import { handleGuildBanAdd } from "./events/guildBanAdd.js";
import { handleGuildMemberRemove } from "./events/guildMemberRemove.js";
import { handleWebhookUpdate } from "./events/webhookUpdate.js";
import { handleGuildMemberAdd } from "./events/guildMemberAdd.js";
import { handleMessageCreate } from "./events/messageCreate.js";
import { createInteractionHandler } from "./events/interactionCreate.js";
import { restoreAfkConnections } from "./lib/voiceManager.js";
import * as whitelistCmd from "./commands/whitelist.js";
import * as antinukeCmd from "./commands/antinuke.js";
import * as logsCmd from "./commands/logs.js";
import * as vcafkCmd from "./commands/vcafk.js";
import * as configCmd from "./commands/config.js";

export function createBot() {
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildModeration,
      GatewayIntentBits.GuildWebhooks,
      GatewayIntentBits.GuildVoiceStates,
      GatewayIntentBits.GuildMessages,
    ],
    partials: [Partials.GuildMember, Partials.User],
  });

  const commands = new Collection<string, typeof whitelistCmd>();
  commands.set(whitelistCmd.data.name, whitelistCmd);
  commands.set(antinukeCmd.data.name, antinukeCmd);
  commands.set(logsCmd.data.name, logsCmd);
  commands.set(vcafkCmd.data.name, vcafkCmd);
  commands.set(configCmd.data.name, configCmd);

  client.once("clientReady", async (c) => {
    handleReady(c);
    await restoreAfkConnections(c);
  });
  client.on("channelDelete", (...args) => handleChannelDelete(...args));
  client.on("roleDelete", (...args) => handleRoleDelete(...args));
  client.on("guildBanAdd", (...args) => handleGuildBanAdd(...args));
  client.on("guildMemberRemove", (...args) => handleGuildMemberRemove(...args));
  client.on("webhooksUpdate", (...args) => handleWebhookUpdate(...args));
  client.on("guildMemberAdd", (...args) => handleGuildMemberAdd(...args));
  client.on("messageCreate", (...args) => handleMessageCreate(...args));
  client.on("interactionCreate", createInteractionHandler(commands));

  return client;
}
