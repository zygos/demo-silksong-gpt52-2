export type AbilityId = 'threadDash';

export type SaveData = {
  version: 1;
  checkpoint: {
    roomKey: string;
    spawnName: string;
  };
  abilities: Record<AbilityId, boolean>;
  currency: number;
};

const STORAGE_KEY = 'silksong_save_v1';

export const DefaultSave: SaveData = {
  version: 1,
  checkpoint: { roomKey: 'hub', spawnName: 'start' },
  abilities: { threadDash: false },
  currency: 0,
};

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return JSON.parse(JSON.stringify(DefaultSave)) as SaveData;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (parsed.version !== 1) return JSON.parse(JSON.stringify(DefaultSave)) as SaveData;

    return {
      version: 1,
      checkpoint: {
        roomKey: parsed.checkpoint?.roomKey ?? DefaultSave.checkpoint.roomKey,
        spawnName: parsed.checkpoint?.spawnName ?? DefaultSave.checkpoint.spawnName,
      },
      abilities: {
        threadDash: !!parsed.abilities?.threadDash,
      },
      currency: typeof parsed.currency === 'number' ? parsed.currency : 0,
    };
  } catch {
    return JSON.parse(JSON.stringify(DefaultSave)) as SaveData;
  }
}

export function saveGame(data: SaveData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}
