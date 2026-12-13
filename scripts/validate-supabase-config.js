const supabaseUrl = process.env.VITE_SUPABASE_URL?.trim();
const publishableKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

function fail(message) {
  console.error(`::error::${message}`);
  process.exit(1);
}

if (!supabaseUrl) {
  fail('Repository Variable VITE_SUPABASE_URL is required for production deployment.');
}

let parsedUrl;
try {
  parsedUrl = new URL(supabaseUrl);
} catch {
  fail('VITE_SUPABASE_URL must be an HTTPS Supabase project URL.');
}

const validUrl = parsedUrl.protocol === 'https:'
  && /^[a-z0-9-]+\.supabase\.co$/.test(parsedUrl.hostname)
  && parsedUrl.pathname === '/'
  && !parsedUrl.username
  && !parsedUrl.password
  && !parsedUrl.port
  && !parsedUrl.search
  && !parsedUrl.hash;

if (!validUrl) {
  fail('VITE_SUPABASE_URL must use the format https://<project-ref>.supabase.co.');
}

if (!publishableKey) {
  fail('Repository Variable VITE_SUPABASE_PUBLISHABLE_KEY is required for production deployment.');
}

const isPublishableKey = /^sb_publishable_[A-Za-z0-9_-]{22}_[A-Za-z0-9_-]{8}$/.test(publishableKey);

function isLegacyAnonKey(value) {
  const parts = value.split('.');
  if (parts.length !== 3 || parts.some(part => !/^[A-Za-z0-9_-]+$/.test(part))) return false;

  try {
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    return header.alg === 'HS256' && claims.role === 'anon';
  } catch {
    return false;
  }
}

if (!isPublishableKey && !isLegacyAnonKey(publishableKey)) {
  fail('VITE_SUPABASE_PUBLISHABLE_KEY must be a Supabase publishable key or a legacy anon key.');
}

console.log('Supabase production configuration format is valid.');
