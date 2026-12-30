import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { STORAGE_BUCKET, SUPABASE_ANON_KEY, SUPABASE_URL } from '../config';

export function isSupabaseConfigured(): boolean {
  const url = (SUPABASE_URL || '').trim();
  const key = (SUPABASE_ANON_KEY || '').trim();
  if (!url || !key) return false;
  if (url.includes('PASTE YOUR') || key.includes('PASTE YOUR') || url.includes('your-project-ref')) return false;
  // Block accidentally configured secret / service_role keys in the browser
  if (key.startsWith('sb_secret_')) return false;
  if (import.meta.env.PROD) {
    return url.startsWith('https://');
  }
  return url.startsWith('https://') || url.startsWith('http://');
}

export const supabase: SupabaseClient | null = isSupabaseConfigured()
  ? createClient(SUPABASE_URL.trim(), SUPABASE_ANON_KEY.trim(), {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export type SchemaCheckResult =
  | { ok: true }
  | { ok: false; reason: 'not_configured' | 'missing_tables' | 'error'; message: string };

export async function checkDatabaseReady(): Promise<SchemaCheckResult> {
  if (!isSupabaseConfigured() || !supabase) {
    return {
      ok: false,
      reason: 'not_configured',
      message: 'Copy .env.example to .env and set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to connect.',
    };
  }

  try {
    // Check gyms table existence (RLS returns empty array or 42501 if exists; 42P01 / PGRST205 if missing)
    const { error: gymsError } = await supabase.from('gyms').select('id').limit(1);
    if (gymsError) {
      const code = gymsError.code || '';
      const msg = (gymsError.message || '').toLowerCase();
      if (
        code === '42P01' ||
        code === 'PGRST205' ||
        msg.includes('could not find the table') ||
        msg.includes('does not exist') ||
        msg.includes('schema cache')
      ) {
        return {
          ok: false,
          reason: 'missing_tables',
          message: 'Supabase is connected, but the GymSuite tables have not been created yet.',
        };
      }
      // Permission denied on anon read is fine — table exists!
      if (code !== '42501' && !msg.includes('permission denied')) {
        return {
          ok: false,
          reason: 'error',
          message: gymsError.message,
        };
      }
    }

    // Also verify platform_settings exists
    const { error: psError } = await supabase.from('platform_settings').select('id').limit(1);
    if (psError) {
      const code = psError.code || '';
      const msg = (psError.message || '').toLowerCase();
      if (
        code === '42P01' ||
        code === 'PGRST205' ||
        msg.includes('could not find the table') ||
        msg.includes('does not exist')
      ) {
        return {
          ok: false,
          reason: 'missing_tables',
          message: 'Some GymSuite tables are missing. Please run the full setup SQL.',
        };
      }
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      reason: 'error',
      message: err instanceof Error ? err.message : 'Unable to reach Supabase.',
    };
  }
}

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

export async function uploadGymMedia(file: File, folder: string): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image must be smaller than 5 MB.');
  }
  const ext = ALLOWED_IMAGE_TYPES[file.type];
  if (!ext) {
    throw new Error('Only JPG, PNG, WebP, or GIF images are allowed.');
  }
  const randBytes = new Uint8Array(6);
  crypto.getRandomValues(randBytes);
  const randHex = Array.from(randBytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const safeName = `${Date.now()}-${randHex}.${ext}`;
  const path = `${folder}/${safeName}`;

  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  });
  if (error) {
    throw new Error(`Upload failed: ${error.message}`);
  }

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
