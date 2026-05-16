export type Punishment = "ban" | "kick" | "strip";

export interface GuildConfig {
  guildId: string;
  logChannelId: string | null;
  afkVoiceChannelId: string | null;
  enabled: boolean;
  punishment: Punishment;
  punishments: {
    channelDelete: Punishment;
    roleDelete: Punishment;
    kick: Punishment;
    ban: Punishment;
    webhookCreate: Punishment;
    botAdd: Punishment;
    everyoneMention: Punishment;
  };
  thresholds: {
    channelDelete: number;
    roleDelete: number;
    kick: number;
    ban: number;
    webhookCreate: number;
    everyoneMention: number;
  };
  timeWindow: number;
}

export interface StorageData {
  guilds: Record<string, GuildConfig>;
  whitelists: Record<string, string[]>;
}

export type ActionType =
  | "channelDelete"
  | "roleDelete"
  | "kick"
  | "ban"
  | "webhookCreate"
  | "botAdd"
  | "everyoneMention";

export interface ActionRecord {
  type: ActionType;
  timestamp: number;
}
