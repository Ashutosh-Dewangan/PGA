import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load backend/.env if present; never throws when missing in production/CI
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const parsedTimeout = Number(process.env.AI_REQUEST_TIMEOUT);

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  aiProvider: process.env.AI_PROVIDER || 'gemini',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  aiRequestTimeout:
    Number.isFinite(parsedTimeout) && parsedTimeout >= 1000 ? parsedTimeout : 20000,
};

export function getSupabaseConfigStatus() {
  const urlConfigured = Boolean(env.supabaseUrl);
  const anonConfigured = Boolean(env.supabaseAnonKey);
  const serviceRoleConfigured = Boolean(env.supabaseServiceRoleKey);

  return {
    urlConfigured,
    anonConfigured,
    serviceRoleConfigured,
    readyForUserClients: urlConfigured && anonConfigured,
    readyForAdminClient: urlConfigured && serviceRoleConfigured,
  };
}

export function getAiConfigStatus() {
  return {
    provider: env.aiProvider,
    model: env.geminiModel,
    apiKeyConfigured: Boolean(env.geminiApiKey),
    timeoutMs: env.aiRequestTimeout,
  };
}
