// Read-only: user ID vs entity ID of project test accounts (to compare with the ID shown in the UI).
const { withDb } = require('../../db-tools/db');
withDb(async (d) => {
  for (const e of process.argv.slice(2)) {
    const [u] = await d.q('SELECT user_id, bhaskar_id FROM uam_user WHERE lower(email)=lower($1)', [e]);
    if (!u) { console.log(e, 'not found'); continue; }
    const ents = await d.q('SELECT e.bhaskar_id AS entity_bhaskar_id, e.entity_type, m.member_role FROM entity_member m JOIN entity e ON e.entity_id = m.entity_id WHERE m.user_id = $1', [u.user_id]);
    console.log(e, 'user', u.bhaskar_id, 'entities', JSON.stringify(ents));
  }
}).catch((err) => console.error('ERR', err.message));
