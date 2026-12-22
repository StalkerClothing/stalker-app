import { createClient } from '@supabase/supabase-js';

// Solo la URL del proyecto y la clave pública (anon/publishable) van en la app.
// Nunca pongas aquí la service_role key ni la contraseña de la base de datos.
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = supabaseConfigured
  ? createClient(supabaseUrl as string, supabaseAnonKey as string)
  : null;
