import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { CharacterId, PlayerState } from '@our-little-christmas/shared';
import { env } from '../config/env';

let client: SupabaseClient | null = null;
let initialized = false;

export function getSupabaseClient(): SupabaseClient | null {
  if (initialized) return client;
  initialized = true;

  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    console.info('[db] Supabase chưa cấu hình — đang chạy ở chế độ in-memory.');
    return null;
  }

  client = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: { persistSession: false },
  });
  return client;
}

export async function loadSavedPositions(): Promise<
  Partial<Record<CharacterId, { x: number; y: number; z: number; rotationY: number }>>
> {
  const supabase = getSupabaseClient();
  if (!supabase) return {};

  const { data, error } = await supabase
    .from('player_positions')
    .select('character_id, x, y, z, rotation_y');

  if (error || !data) {
    console.warn('[db] Không tải được vị trí đã lưu:', error?.message);
    return {};
  }

  const result: Partial<Record<CharacterId, { x: number; y: number; z: number; rotationY: number }>> = {};
  for (const row of data) {
    const id = row.character_id;
    if (id === 'hiu' || id === 'be') {
      const characterId: CharacterId = id;
      result[characterId] = {
        x: Number(row.x),
        y: Number(row.y),
        z: Number(row.z),
        rotationY: Number(row.rotation_y),
      };
    }
  }
  return result;
}

export async function savePlayerPosition(player: PlayerState): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const { error } = await supabase.from('player_positions').upsert(
    {
      character_id: player.characterId,
      x: player.position.x,
      y: player.position.y,
      z: player.position.z,
      rotation_y: player.rotationY,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'character_id' },
  );

  if (error) {
    console.warn(`[db] Lưu vị trí ${player.characterId} thất bại:`, error.message);
  }
}
