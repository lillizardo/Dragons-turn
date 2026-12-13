import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

let supabase = null;
let supabaseConfigError = '';

if (!supabaseUrl || !supabasePublishableKey) {
  const missing = [
    !supabaseUrl && 'VITE_SUPABASE_URL',
    !supabasePublishableKey && 'VITE_SUPABASE_PUBLISHABLE_KEY',
  ].filter(Boolean);
  supabaseConfigError = `Не заданы настройки Supabase: ${missing.join(', ')}. Заполните их в локальном файле .env.local и перезапустите приложение.`;
} else {
  try {
    supabase = createClient(supabaseUrl, supabasePublishableKey);
  } catch {
    supabaseConfigError = 'Не удалось создать подключение Supabase. Проверьте настройки в локальном файле .env.local.';
  }
}

export { supabase, supabaseConfigError };
