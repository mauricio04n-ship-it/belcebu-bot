import { REST, Routes } from "discord.js";
import * as whitelistCmd from "./commands/whitelist.js";
import * as antinukeCmd from "./commands/antinuke.js";
import * as logsCmd from "./commands/logs.js";
import * as vcafkCmd from "./commands/vcafk.js";
import * as configCmd from "./commands/config.js";

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.DISCORD_CLIENT_ID;

if (!token || !clientId) {
  console.error("[deploy] DISCORD_TOKEN o DISCORD_CLIENT_ID no están definidos.");
  process.exit(1);
}

const commands = [
  whitelistCmd.data.toJSON(),
  antinukeCmd.data.toJSON(),
  logsCmd.data.toJSON(),
  vcafkCmd.data.toJSON(),
  configCmd.data.toJSON(),
];

const GUILD_ID = process.env.DEPLOY_GUILD_ID;
const rest = new REST().setToken(token);

const route = GUILD_ID
  ? Routes.applicationGuildCommands(clientId, GUILD_ID)
  : Routes.applicationCommands(clientId);

const scope = GUILD_ID ? `servidor ${GUILD_ID}` : "global";
console.log(`[deploy] Registrando comandos slash (${scope})...`);

rest
  .put(route, { body: commands })
  .then((data) => {
    const arr = data as unknown[];
    console.log(`[deploy] ${arr.length} comando(s) registrado(s) correctamente (${scope}).`);
  })
  .catch((err) => {
    console.error("[deploy] Error al registrar comandos:", err);
    process.exit(1);
  });
