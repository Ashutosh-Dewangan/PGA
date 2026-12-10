import { getSupabaseAdmin } from '../backend/src/config/supabase.js';

export default async function globalTeardown() {
  try {
    const admin = getSupabaseAdmin();
    const deletedIds = new Set();

    if (process.env.PGA_E2E_USER_ID) {
      const { error } = await admin.auth.admin.deleteUser(process.env.PGA_E2E_USER_ID);
      if (!error) {
        deletedIds.add(process.env.PGA_E2E_USER_ID);
      }
    }

    // Clean up any test users provisioned during auth/signup specs (pga.e2e.* prefix)
    const { data: listData, error: listError } = await admin.auth.admin.listUsers({
      page: 1,
      perPage: 200,
    });

    if (!listError && Array.isArray(listData?.users)) {
      for (const user of listData.users) {
        if (
          typeof user.email === 'string' &&
          user.email.toLowerCase().startsWith('pga.e2e.') &&
          !deletedIds.has(user.id)
        ) {
          await admin.auth.admin.deleteUser(user.id);
          deletedIds.add(user.id);
        }
      }
    }

    console.log(
      `[E2E GlobalTeardown] Cleaned up ${deletedIds.size} isolated E2E test user(s).`
    );
  } catch (err) {
    console.warn(`[E2E GlobalTeardown] Cleanup warning: ${err?.message || 'error'}`);
  }
}
