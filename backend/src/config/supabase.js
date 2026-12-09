import { createClient } from '@supabase/supabase-js';
import { env, getSupabaseConfigStatus } from './env.js';

let adminClient = null;
let publicClient = null;

const BASE_CLIENT_OPTIONS = {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
};

/**
 * Returns non-sensitive readiness flags for Supabase configuration.
 */
export function isSupabaseConfigured() {
  return getSupabaseConfigStatus().readyForUserClients;
}

/**
 * Returns the backend-only Supabase admin client (service-role key).
 * NEVER expose this client or SUPABASE_SERVICE_ROLE_KEY to the frontend.
 */
export function getSupabaseAdmin() {
  const status = getSupabaseConfigStatus();
  if (!status.readyForAdminClient) {
    const err = new Error(
      'Supabase admin client is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env.'
    );
    err.statusCode = 503;
    throw err;
  }

  if (!adminClient) {
    adminClient = createClient(
      env.supabaseUrl,
      env.supabaseServiceRoleKey,
      BASE_CLIENT_OPTIONS
    );
  }

  return adminClient;
}

/**
 * Returns a stateless anon Supabase client for verifying tokens / public auth calls.
 */
export function getSupabasePublic() {
  const status = getSupabaseConfigStatus();
  if (!status.readyForUserClients) {
    const err = new Error(
      'Supabase public client is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY in backend/.env.'
    );
    err.statusCode = 503;
    throw err;
  }

  if (!publicClient) {
    publicClient = createClient(
      env.supabaseUrl,
      env.supabaseAnonKey,
      BASE_CLIENT_OPTIONS
    );
  }

  return publicClient;
}

/**
 * Creates a per-request Supabase client scoped to the caller's JWT.
 * All database queries performed with this client automatically enforce PostgreSQL RLS policies.
 */
export function createUserSupabaseClient(accessToken) {
  if (!accessToken) {
    const err = new Error('Access token is required to create a user-scoped Supabase client.');
    err.statusCode = 401;
    throw err;
  }

  const status = getSupabaseConfigStatus();
  if (!status.readyForUserClients) {
    const err = new Error(
      'Supabase client is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY in backend/.env.'
    );
    err.statusCode = 503;
    throw err;
  }

  return createClient(env.supabaseUrl, env.supabaseAnonKey, {
    ...BASE_CLIENT_OPTIONS,
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}
