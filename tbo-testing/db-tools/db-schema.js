// Prints the columns of the tables that back the TBO / Investor / dashboard journeys (structure only, no data).
const { withDb } = require('./db');

const TABLES = ['uam_user', 'contact_card', 'user_persona', 'persona_profile', 'role_master', 'idr_consent', 'entity', 'entity_member', 'doc_document', 'uam_outbox'];

withDb(async (db) => {
  const like = await db.raw(`SELECT table_name FROM information_schema.tables WHERE table_schema = 'application'
    AND (table_name ILIKE '%notif%' OR table_name ILIKE '%alert%' OR table_name ILIKE '%bell%' OR table_name ILIKE '%message%' OR table_name ILIKE '%profile%' OR table_name ILIKE '%persona%')
    ORDER BY 1`);
  console.log('related tables:', like.map((r) => r.table_name).join(', '));
  for (const t of [...TABLES, ...like.map((r) => r.table_name).filter((n) => !TABLES.includes(n) && !/^bhaskar|^sih|^users/i.test(n))]) {
    const cols = await db.raw(`SELECT column_name, data_type, is_nullable FROM information_schema.columns
      WHERE table_schema = 'application' AND table_name = $1 ORDER BY ordinal_position`, [t]);
    if (!cols.length) { console.log(`\n${t}: (not found)`); continue; }
    const idx = await db.raw(`SELECT indexname, indexdef FROM pg_indexes WHERE schemaname = 'application' AND tablename = $1 AND indexdef ILIKE '%UNIQUE%'`, [t]);
    console.log(`\n${t} (${cols.length} columns): ` + cols.map((c) => `${c.column_name}:${c.data_type.replace('timestamp with time zone', 'timestamptz').replace('character varying', 'varchar')}${c.is_nullable === 'NO' ? '*' : ''}`).join(', '));
    if (idx.length) console.log('  unique: ' + idx.map((i) => i.indexdef.replace(/^CREATE UNIQUE INDEX (\S+) ON \S+ USING btree /, '$1 ')).join(' | '));
  }
}).catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
