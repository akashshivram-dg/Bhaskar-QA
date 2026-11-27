// Reads ONLY the QA test users (qa.tbo.*@example.com) and their contact card, personas, profiles,
// consents, outbox events and notifications - to compare with what the UI showed. Read-only.
const { withDb } = require('./db');

const EMAIL_LIKE = 'qa.tbo.%@example.com';

withDb(async (db) => {
  const users = await db.q(`SELECT user_id, keycloak_id, bhaskar_id, account_type, first_name, last_name, nationality, email, mobile_number,
      mobile_verified, notify_email, notify_sms, notify_in_app, status, created_at, last_login_at
    FROM uam_user WHERE email ILIKE $1 ORDER BY created_at`, [EMAIL_LIKE]);
  console.log(`QA users found: ${users.length}`);
  const roles = Object.fromEntries((await db.q('SELECT role_id, role_code, role_name, pan_required, verification_required, profile_form_key FROM role_master')).map((r) => [r.role_id, r]));
  for (const u of users) {
    console.log(`\n=== ${u.bhaskar_id} | ${u.email} | ${u.account_type} | status=${u.status} | nationality=${u.nationality} | mobile_verified=${u.mobile_verified} | notify e/s/i=${u.notify_email}/${u.notify_sms}/${u.notify_in_app} | last_login=${u.last_login_at ? u.last_login_at.toISOString() : '-'}`);
    const [cc] = await db.q(`SELECT year_of_birth, gender, country_of_residence_id, pincode, pin_found, state_code, district_code, state_name, district_name,
        pan, pan_status, is_primary, secondary_email, secondary_phone, status, submitted_at FROM contact_card WHERE user_id = $1`, [u.user_id]);
    console.log('  contact_card:', cc ? JSON.stringify(cc) : 'none');
    const personas = await db.q(`SELECT user_persona_id, role_id, status, verification_status, completion_pct, is_default, published_at, show_in_directory, deleted_at
      FROM user_persona WHERE user_id = $1 ORDER BY created_at`, [u.user_id]);
    for (const p of personas) {
      const r = roles[p.role_id] || {};
      console.log(`  persona ${r.role_code} (${r.role_name}) | status=${p.status} | verification=${p.verification_status} | completion=${p.completion_pct}% | default=${p.is_default} | published=${p.published_at ? 'yes' : 'no'} | directory=${p.show_in_directory} | pan_required=${r.pan_required} | verification_required=${r.verification_required} | form=${r.profile_form_key}`);
      const [pp] = await db.q('SELECT form_key, form_version, primary_sector_id, sectors_of_interest, profile_picture_file_id, stage, data, visibility, section_visibility FROM persona_profile WHERE user_persona_id = $1', [p.user_persona_id]);
      if (pp) {
        const d = pp.data || {};
        console.log(`    profile form=${pp.form_key} v${pp.form_version} | primary_sector=${pp.primary_sector_id || '-'} | sectors_of_interest=${(pp.sectors_of_interest || []).length} | picture=${pp.profile_picture_file_id ? 'yes' : 'no'} | stage=${pp.stage || '-'}`);
        console.log(`    data keys: ${Object.keys(d).join(', ')}`);
        const pick = ['professionalHeadline', 'isProfessional', 'totalYearsOfExperience', 'currentCourse', 'educationalBackground', 'stakeholdersToEngageWith', 'possibleRoleForCollaboration', 'startupConnectionStage', 'roleDetails', 'investorDetails', 'notifications'];
        for (const k of pick) if (k in d) console.log(`      ${k} = ${JSON.stringify(d[k]).slice(0, 220)}`);
        console.log(`    section_visibility = ${JSON.stringify(pp.section_visibility).slice(0, 300)}`);
      }
    }
    const consents = await db.q('SELECT purpose, notice_version, action, recorded_at FROM idr_consent WHERE user_id = $1 ORDER BY recorded_at', [u.user_id]);
    console.log(`  consents (${consents.length}): ${consents.map((c) => `${c.purpose}/${c.action}/${c.notice_version}`).join('; ') || 'none'}`);
    const events = await db.q(`SELECT event_type, count(*)::int AS n, max(published_at) AS last_published FROM uam_outbox
      WHERE aggregate_id = ANY($1) OR payload::text ILIKE $2 GROUP BY event_type ORDER BY event_type`, [[u.user_id, u.bhaskar_id].filter(Boolean), '%' + u.user_id + '%']);
    console.log(`  outbox events: ${events.map((e) => `${e.event_type} x${e.n}${e.last_published ? '' : ' (not published)'}`).join('; ') || 'none'}`);
    const notes = await db.raw(`SELECT "notificationType", count(*)::int AS n FROM application.notifications WHERE "userId" = ANY($1) GROUP BY 1`, [[u.user_id, u.keycloak_id, u.bhaskar_id].filter(Boolean).map(String)]).catch((e) => [{ notificationType: 'error: ' + e.message, n: 0 }]);
    console.log(`  notifications table rows: ${notes.map((n) => `${n.notificationType} x${n.n}`).join('; ') || 'none'}`);
  }
}).catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
