import app from './app.js';
import { env, getSupabaseConfigStatus } from './config/env.js';

const server = app.listen(env.port, () => {
  const supabase = getSupabaseConfigStatus();
  console.log(`PGA backend listening on http://localhost:${env.port} (${env.nodeEnv})`);
  console.log(
    `Supabase config readiness -> userClient: ${supabase.readyForUserClients}, adminClient: ${supabase.readyForAdminClient}`
  );
});

export default server;
