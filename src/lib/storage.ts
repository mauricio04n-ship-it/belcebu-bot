import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import type { StorageData, GuildConfig } from "../types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_PATH = join(__dirname, "../../data/storage.json");

const DEFAULT_THRESHOLDS = {
  channelDelete: 1,
  roleDelete: 1,
  kick: 1,
  ban: 1,
  webhookCreate: 1,
  everyoneMention: 1,
};

const DEFAULT_PUNISHMENTS = {
  channelDelete: "ban" as const,
  roleDelete: "ban" as const,
  kick: "ban" as const,
  ban: "ban" as const,
  webhookCreate: "ban" as const,
  botAdd: "ban" as const,
  everyoneMention: "strip" as const,
};

const DEFAULT_GUILD = (guildId: string): GuildConfig => ({
  guildId,
  logChannelId: null,
  afkVoiceChannelId: null,
  enabled: true,
  punishment: "ban",
  punishments: { ...DEFAULT_PUNISHMENTS },
  thresholds: { ...DEFAULT_THRESHOLDS },
  timeWindow: 10000,
});

function ensureDir() {
  const dir = dirname(DATA_PATH);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
}

function load(): StorageData {
  ensureDir();
  if (!existsSync(DATA_PATH)) {
    const initial: StorageData = { guilds: {}, whitelists: {} };
    writeFileSync(DATA_PATH, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(readFileSync(DATA_PATH, "utf-8")) as StorageData;
}

function save(data: StorageData) {
  ensureDir();
  writeFileSync(DATA_PATH, JSON.stringify(data, null, 2));
}

function migrateGuildConfig(config: GuildConfig): GuildConfig {
  let changed = false;
  const def = DEFAULT_GUILD(config.guildId);

  if (!config.punishments) {
    config.punishments = { ...DEFAULT_PUNISHMENTS };
    changed = true;
  } else {
    for (const key of Object.keys(def.punishments) as (keyof typeof def.punishments)[]) {
      if (!config.punishments[key]) {
        config.punishments[key] = DEFAULT_PUNISHMENTS[key];
        changed = true;
      }
    }
  }

  if (config.thresholds === undefined) {
    config.thresholds = { ...DEFAULT_THRESHOLDS };
    changed = true;
  } else {
    for (const key of Object.keys(def.thresholds) as (keyof typeof def.thresholds)[]) {
      if (config.thresholds[key] === undefined) {
        config.thresholds[key] = DEFAULT_THRESHOLDS[key];
        changed = true;
      }
    }
  }

  if (config.afkVoiceChannelId === undefined) { config.afkVoiceChannelId = null; changed = true; }
  if (config.logChannelId === undefined) { config.logChannelId = null; changed = true; }
  if (config.enabled === undefined) { config.enabled = true; changed = true; }
  if (config.punishment === undefined) { config.punishment = "ban"; changed = true; }
  if (config.timeWindow === undefined) { config.timeWindow = 10000; changed = true; }

  return { changed: changed as unknown as boolean, ...config } as GuildConfig & { changed: boolean };
}

export function getGuildConfig(guildId: string): GuildConfig {
  const data = load();
  if (!data.guilds[guildId]) {
    data.guilds[guildId] = DEFAULT_GUILD(guildId);
    save(data);
    return data.guilds[guildId]!;
  }

  const result = migrateGuildConfig(data.guilds[guildId]!);
  const { changed, ...config } = result as GuildConfig & { changed: boolean };
  data.guilds[guildId] = config;
  if (changed) save(data);
  return config;
}

export function updateGuildConfig(guildId: string, patch: Partial<GuildConfig>) {
  const data = load();
  const current = data.guilds[guildId] ?? DEFAULT_GUILD(guildId);
  data.guilds[guildId] = { ...current, ...patch };
  save(data);
}

export function getWhitelist(guildId: string): string[] {
  const data = load();
  return data.whitelists[guildId] ?? [];
}

export function addToWhitelist(guildId: string, userId: string): boolean {
  const data = load();
  if (!data.whitelists[guildId]) data.whitelists[guildId] = [];
  if (data.whitelists[guildId]!.includes(userId)) return false;
  data.whitelists[guildId]!.push(userId);
  save(data);
  return true;
}

export function removeFromWhitelist(guildId: string, userId: string): boolean {
  const data = load();
  if (!data.whitelists[guildId]) return false;
  const idx = data.whitelists[guildId]!.indexOf(userId);
  if (idx === -1) return false;
  data.whitelists[guildId]!.splice(idx, 1);
  save(data);
  return true;
}

export function isWhitelisted(guildId: string, userId: string): boolean {
  return getWhitelist(guildId).includes(userId);
}
