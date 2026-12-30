// ============================================================
// GymSuite — Runtime Configuration (Loaded from .env)
// Copy .env.example to .env and set your values there.
// IMPORTANT: Vite exposes VITE_* variables to the browser bundle.
// Only use public/publishable keys here — NEVER service_role keys.
// ============================================================

export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim();
export const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const SUPER_ADMIN_EMAIL = (import.meta.env.VITE_SUPER_ADMIN_EMAIL || '').trim();
export const STORAGE_BUCKET = (import.meta.env.VITE_STORAGE_BUCKET || 'gym-media').trim();
