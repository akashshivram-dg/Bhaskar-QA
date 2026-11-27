// Read-only: QA organisation users (qa.org.*@example.com by default, or the e-mails / BHASKAR IDs given as arguments)
// with their entity, entity membership, personas, contact card, documents and consents. Prints JSON per user.
//   node db-org.js                      -> all qa.org.% users
//   node db-org.js OI-1126-1000CR ...   -> only these users (BHASKAR ID or e-mail)
//   node db-org.js --roles              -> organisation rows of role_master
const { withDb } = require('./db');

const args = process.argv.slice(2);

async function orgUsers(db, keys) {
  const users = keys.length
    ? await db.q(`SELECT * FROM uam_user WHERE bhaskar_id = ANY($1) OR lower(email) = ANY($2) ORDER BY created_at`, [keys, keys.map((k) => k.toLowerCase())])
    : await db.q(`SELECT * FROM uam_user WHERE email ILIKE 'qa.org.%@example.com' ORDER BY created_at`);
  const out = [];
  for (const u of users) {
    const members = await db.q(`SELECT entity_member_id, entity_id, member_role, status, role_codes, permissions_template, created_at FROM entity_member WHERE user_id = $1`, [u.user_id]);
    const entityIds = members.map((m) => m.entity_id);
    const entities = entityIds.length ? await db.q(`SELECT entity_id, bhaskar_id, entity_kind, status, legal_name, entity_type, entity_type_other, cin_llpin, pan, gstin,
        date_of_incorporation, founding_year, registered_address, correspondence_address, hq_country_id, hq_state, hq_city, founding_team, verification_status,
        mca_checked_at, mca_source, show_in_directory, created_at FROM entity WHERE entity_id = ANY($1)`, [entityIds]) : [];
    const personas = await db.q(`SELECT up.user_persona_id, r.role_code, r.role_group, r.verification_required, r.pan_required, r.entity_required, up.entity_id, up.status, up.verification_status,
        up.completion_pct, up.is_default, up.published_at, up.show_in_directory, up.deleted_at FROM user_persona up JOIN role_master r ON r.role_id = up.role_id WHERE up.user_id = $1 ORDER BY up.created_at`, [u.user_id]);
    const [cc] = await db.q(`SELECT year_of_birth, year_of_incorporation, country_of_residence_id, pincode, pin_found, state_code, district_code, pan, pan_status, is_primary,
        secondary_email, secondary_email_verified, secondary_phone, status, submitted_at FROM contact_card WHERE user_id = $1`, [u.user_id]);
    const owners = [u.user_id, ...entityIds, ...personas.map((p) => p.user_persona_id)].map(String);
    const docs = await db.q(`SELECT document_id, owner_type, owner_id, document_type, audience, current_version, created_at FROM doc_document WHERE owner_id = ANY($1) OR uploaded_by = $2 ORDER BY created_at`, [owners, u.user_id]);
    const pdocs = entityIds.length ? await db.q(`SELECT document_id, type, title, status, visibility, created_at FROM profile_document WHERE entity_id = ANY($1)`, [entityIds]) : [];
    const consents = await db.q(`SELECT purpose, notice_version, action, recorded_at FROM idr_consent WHERE user_id = $1 ORDER BY recorded_at`, [u.user_id]);
    const profiles = [];
    for (const p of personas) {
      const [pp] = await db.q('SELECT form_key, form_version, primary_sector_id, data FROM persona_profile WHERE user_persona_id = $1', [p.user_persona_id]);
      if (pp) profiles.push({ role: p.role_code, form_key: pp.form_key, form_version: pp.form_version, roleDetails: (pp.data || {}).roleDetails || null, dataKeys: Object.keys(pp.data || {}) });
    }
    const joins = await db.raw(`SELECT table_name FROM information_schema.tables WHERE table_schema = 'application' AND table_name ILIKE '%join%'`);
    out.push({
      user: { bhaskar_id: u.bhaskar_id, email: u.email, account_type: u.account_type, entity_name: u.entity_name, first_name: u.first_name, last_name: u.last_name, nationality: u.nationality,
        mobile: u.mobile_number, mobile_verified: u.mobile_verified, status: u.status, created_at: u.created_at },
      entity_member: members, entity: entities, user_persona: personas, contact_card: cc || null, doc_document: docs, profile_document: pdocs, idr_consent: consents, persona_profile: profiles,
      join_tables: joins.map((j) => j.table_name),
    });
  }
  return out;
}

if (require.main === module) withDb(async (db) => {
  if (args[0] === '--roles') {
    console.log(JSON.stringify(await db.q(`SELECT role_code, role_name, role_group, pan_required, entity_required, verification_required, profile_form_key, display_order, active FROM role_master ORDER BY role_group, display_order`), null, 1));
    return;
  }
  if (args[0] === '--table') {
    const cols = await db.raw(`SELECT column_name, data_type FROM information_schema.columns WHERE table_schema='application' AND table_name=$1 ORDER BY ordinal_position`, [args[1]]);
    console.log(cols.map((c) => c.column_name + ':' + c.data_type).join(', '));
    return;
  }
  const res = await orgUsers(db, args);
  console.log(JSON.stringify(res, null, 1));
}).catch((e) => { console.error('FAILED:', e.message); process.exit(1); });

module.exports = { orgUsers };
