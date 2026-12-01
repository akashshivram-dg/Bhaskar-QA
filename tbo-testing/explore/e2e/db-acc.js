// Read-only: state of candidate project test accounts (no personal data printed beyond the test e-mails).
const { withDb } = require('../../db-tools/db');
const emails = process.argv.slice(2);
withDb(async (d) => {
  for (const e of emails) {
    const [u] = await d.q('SELECT user_id, bhaskar_id, account_type, first_name, last_name, status, mobile_verified, to_char(last_login_at, \'YYYY-MM-DD HH24:MI\') AS last_login FROM uam_user WHERE lower(email)=lower($1)', [e]);
    if (!u) { console.log(e, 'NOT FOUND'); continue; }
    const per = await d.q('SELECT r.role_code, up.status, up.verification_status, up.completion_pct, up.published_at IS NOT NULL AS published, up.deleted_at IS NOT NULL AS deleted FROM user_persona up JOIN role_master r ON r.role_id=up.role_id WHERE up.user_id=$1', [u.user_id]);
    const [cc] = await d.q('SELECT pan IS NOT NULL AS has_pan, pincode, status FROM contact_card WHERE user_id=$1', [u.user_id]);
    delete u.user_id;
    console.log(e, JSON.stringify(u), 'personas:', JSON.stringify(per), 'cc:', JSON.stringify(cc || null));
  }
}).catch((err) => console.error('ERR', err.message));
