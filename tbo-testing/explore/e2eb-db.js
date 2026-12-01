const { withDb } = require('../db-tools/db');
module.exports = async function check(emails) {
  await withDb(async (db) => {
    for (const em of emails) {
      const u = await db.q(`select * from uam_user where lower(email)=lower($1)`, [em]);
      const uid = u[0].user_id || u[0].uam_user_id || Object.values(u[0])[0];
      const key = Object.keys(u[0]).find(k=>/^(user_id|uam_user_id|id)$/.test(k));
      const cc = await db.q(`select year_of_birth,gender,pincode,state_name,district_name,pan,status,submitted_at,is_primary,secondary_email,secondary_phone from contact_card where user_id=$1`, [u[0][key]]);
      const up = await db.q(`select user_persona_id,role_id,status,completion_pct,published_at,verification_status from user_persona where user_id=$1`, [u[0][key]]);
      console.log(em, 'cc', JSON.stringify(cc), 'persona', JSON.stringify(up));
    }
  });
};
if (require.main === module) module.exports(process.argv.slice(2)).catch(e=>console.log('ERR', e.message.slice(0,200)));
