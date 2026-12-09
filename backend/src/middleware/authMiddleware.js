import {
  getSupabasePublic,
  createUserSupabaseClient,
  isSupabaseConfigured,
} from '../config/supabase.js';

/**
 * Verifies the incoming Supabase Bearer JWT and attaches:
 * - req.user: authenticated Supabase user object
 * - req.accessToken: raw bearer token
 * - req.supabase: RLS-enforced Supabase client scoped to this user
 */
export async function requireAuth(req, res, next) {
  try {
    if (!isSupabaseConfigured()) {
      return res.status(503).json({
        error: 'Authentication service is not configured yet.',
      });
    }

    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Missing or invalid Authorization Bearer token.',
      });
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      return res.status(401).json({
        error: 'Empty authentication token.',
      });
    }

    const supabasePublic = getSupabasePublic();
    const { data, error } = await supabasePublic.auth.getUser(token);

    if (error || !data?.user) {
      return res.status(401).json({
        error: 'Invalid or expired authentication token.',
      });
    }

    req.user = data.user;
    req.accessToken = token;
    req.supabase = createUserSupabaseClient(token);
    return next();
  } catch (err) {
    return next(err);
  }
}
