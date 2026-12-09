import { getSupabaseConfigStatus } from '../config/env.js';

export function getHealth(_req, res) {
  const supabase = getSupabaseConfigStatus();

  res.status(200).json({
    status: 'ok',
    service: 'pga-backend',
    timestamp: new Date().toISOString(),
    supabase: {
      urlConfigured: supabase.urlConfigured,
      anonConfigured: supabase.anonConfigured,
      serviceRoleConfigured: supabase.serviceRoleConfigured,
      ready: supabase.readyForUserClients,
    },
  });
}
