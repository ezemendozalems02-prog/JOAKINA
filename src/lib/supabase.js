import { createClient } from '@supabase/supabase-js'

/**
 * Cliente de Supabase. Sólo usa la clave PUBLICABLE (segura en el navegador: RLS decide qué se puede hacer).
 * Nunca pongas acá la service_role ni la contraseña de la base.
 * Sin las variables de entorno, la web funciona en modo local (demo en el navegador).
 */
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = url && key ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } }) : null
export const hasDb = !!supabase
