import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { getSupabaseAdmin } from '../backend/src/config/supabase.js';

export default async function globalSetup() {
  await fs.mkdir(path.resolve('test-results/screenshots'), { recursive: true });

  const admin = getSupabaseAdmin();
  const uniqueSuffix = `${Date.now()}.${Math.floor(Math.random() * 10000)}`;
  const email = `pga.e2e.primary.${uniqueSuffix}@example.com`;
  const password = `PgaE2E!${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: 'Aarav Test',
      name: 'Aarav Test',
    },
  });

  if (error || !data?.user) {
    throw new Error(
      `Failed to provision isolated E2E test user: ${error?.message || 'unknown error'}`
    );
  }

  process.env.PGA_E2E_USER_ID = data.user.id;
  process.env.PGA_E2E_EMAIL = email;
  process.env.PGA_E2E_PASSWORD = password;

  console.log(`[E2E GlobalSetup] Provisioned isolated test user (${data.user.id}).`);
}
