import type { Client } from "discord.js";

export function handleReady(client: Client<true>) {
  console.log(`[bot] Conectado como ${client.user.tag}`);
  console.log(`[bot] Sirviendo ${client.guilds.cache.size} servidor(es)`);
}
