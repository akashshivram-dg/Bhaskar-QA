// Connectivity and safety check for the SIT database: who am I, is the session read-only,
// schema version, number of tables, and whether row-level security (tenant rule) is enforced.
const { withDb } = require('./db');

withDb(async (db) => {
  const [who] = await db.raw("SELECT current_user AS db_user, current_database() AS db, split_part(version(), ',', 1) AS version");
  console.log('connected:', who.db, '|', who.version, '| as read-only user:', who.db_user ? 'yes' : '?');
  const [ro] = await db.raw('SHOW default_transaction_read_only');
  console.log('session read-only:', ro.default_transaction_read_only);
  const priv = await db.raw(`SELECT has_table_privilege(current_user, 'application.uam_user', 'SELECT') AS can_select,
    has_table_privilege(current_user, 'application.uam_user', 'INSERT') AS can_insert,
    has_table_privilege(current_user, 'application.uam_user', 'UPDATE') AS can_update,
    has_table_privilege(current_user, 'application.uam_user', 'DELETE') AS can_delete`);
  console.log('privileges on uam_user:', JSON.stringify(priv[0]));
  const [t] = await db.raw("SELECT count(*)::int AS tables FROM information_schema.tables WHERE table_schema = 'application' AND table_type = 'BASE TABLE'");
  console.log('tables in schema application:', t.tables, '(guide: 163)');
  const fw = await db.raw("SELECT version, description, installed_on FROM application.flyway_schema_history WHERE success ORDER BY installed_rank DESC LIMIT 1").catch((e) => [{ error: e.message }]);
  console.log('latest Flyway script:', JSON.stringify(fw[0]), '(guide: 98 on DEV)');
  const rls = await db.raw("SELECT count(*)::int AS n FROM pg_tables WHERE schemaname = 'application' AND rowsecurity");
  console.log('tables with row-level security:', rls[0].n, '(guide: 110)');
  // RLS behaviour: without a tenant the guide says queries fail with "app.tenant_id is not set"
  const noTenant = await db.raw('SELECT count(*)::int AS n FROM application.uam_user').then((r) => `returned ${r[0].n} rows (no error)`).catch((e) => `error: ${e.message}`);
  console.log('uam_user without tenant ->', noTenant);
  const withTenant = await db.q('SELECT count(*)::int AS n FROM uam_user').then((r) => `${r[0].n} rows`).catch((e) => `error: ${e.message}`);
  console.log('uam_user with tenant bhaskar ->', withTenant);
}).catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
