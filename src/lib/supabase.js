import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

export function getAuthRedirectUrl(flow) {
  const url = new URL(window.location.pathname, window.location.origin);
  url.searchParams.set('auth', flow);
  return url.toString();
}

let supabase = null;
let supabaseConfigError = '';

if (!supabaseUrl || !supabasePublishableKey) {
  supabaseConfigError = 'Сейчас не удаётся подключиться к сервису входа. Обновите страницу или попробуйте позже.';
} else {
  try {
    supabase = createClient(supabaseUrl, supabasePublishableKey);
  } catch {
    supabaseConfigError = 'Сейчас не удаётся подключиться к сервису входа. Обновите страницу или попробуйте позже.';
  }
}

export { supabase, supabaseConfigError };
