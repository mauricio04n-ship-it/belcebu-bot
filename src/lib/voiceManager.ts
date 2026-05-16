import {
  joinVoiceChannel,
  VoiceConnectionStatus,
  entersState,
  getVoiceConnection,
} from "@discordjs/voice";
import type { Client, Guild } from "discord.js";
import { ChannelType } from "discord.js";
import { getGuildConfig, updateGuildConfig } from "./storage.js";

const reconnectTimers = new Map<string, NodeJS.Timeout>();

export async function joinAfkChannel(guild: Guild): Promise<boolean> {
  const config = getGuildConfig(guild.id);
  if (!config.afkVoiceChannelId) return false;

  try {
    const channel = await guild.channels.fetch(config.afkVoiceChannelId);
    if (!channel || channel.type !== ChannelType.GuildVoice) return false;

    const existing = getVoiceConnection(guild.id);
    if (existing && existing.state.status !== VoiceConnectionStatus.Destroyed) {
      return true;
    }

    const connection = joinVoiceChannel({
      channelId: channel.id,
      guildId: guild.id,
      adapterCreator: guild.voiceAdapterCreator,
      selfDeaf: true,
      selfMute: true,
    });

    connection.on(VoiceConnectionStatus.Disconnected, async () => {
      try {
        await Promise.race([
          entersState(connection, VoiceConnectionStatus.Signalling, 5_000),
          entersState(connection, VoiceConnectionStatus.Connecting, 5_000),
        ]);
      } catch {
        scheduleReconnect(guild);
      }
    });

    connection.on(VoiceConnectionStatus.Destroyed, () => {
      scheduleReconnect(guild);
    });

    return true;
  } catch {
    return false;
  }
}

function scheduleReconnect(guild: Guild) {
  const config = getGuildConfig(guild.id);
  if (!config.afkVoiceChannelId) return;

  const existing = reconnectTimers.get(guild.id);
  if (existing) clearTimeout(existing);

  const timer = setTimeout(async () => {
    reconnectTimers.delete(guild.id);
    await joinAfkChannel(guild);
  }, 5_000);

  reconnectTimers.set(guild.id, timer);
}

export function leaveVoice(guildId: string) {
  const connection = getVoiceConnection(guildId);
  if (connection) {
    const existing = reconnectTimers.get(guildId);
    if (existing) clearTimeout(existing);
    reconnectTimers.delete(guildId);
    connection.destroy();
  }
}

export async function restoreAfkConnections(client: Client) {
  for (const [, guild] of client.guilds.cache) {
    const config = getGuildConfig(guild.id);
    if (config.afkVoiceChannelId) {
      await joinAfkChannel(guild);
    }
  }
}

export async function setAfkChannel(guild: Guild, channelId: string | null): Promise<boolean> {
  if (!channelId) {
    leaveVoice(guild.id);
    updateGuildConfig(guild.id, { afkVoiceChannelId: null });
    return true;
  }

  updateGuildConfig(guild.id, { afkVoiceChannelId: channelId });
  return joinAfkChannel(guild);
}
