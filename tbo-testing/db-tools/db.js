// Read-only access to the SIT BHASKAR database (bhaskar_app, schema "application") through the SSH bastion.
// Access details come from the project's git-ignored .env (DB_SSH_*, DB_HOST, DB_PORT, DB_USER, DB_PASSWORD,
// DB_NAME, DB_SCHEMA, DB_TENANT). Values are never printed.
//
// Safety: the session is set to read-only (default_transaction_read_only), every query runs inside a
// READ ONLY transaction with a 15 s statement timeout, and the tenant (app.tenant_id) is set per query
// as the DBA handover guide requires.
const fs = require('fs');
const net = require('net');
const path = require('path');
const { Client: SSHClient } = require('ssh2');
const { Client: PGClient } = require('pg');

const ENV_FILE = path.join(__dirname, '..', '..', '.env');

function loadEnv(file = ENV_FILE) {
  const env = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let v = m[2];
    if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
    env[m[1]] = v;
  }
  return env;
}

/**
 * Opens the SSH tunnel and a read-only PostgreSQL session, runs fn(db), then closes everything.
 * db.q(sql, params, tenant?) returns rows; db.raw(sql, params) runs without setting a tenant (for catalogue queries).
 */
async function withDb(fn, opts = {}) {
  const env = loadEnv();
  const tenant = opts.tenant || env.DB_TENANT || 'bhaskar';
  const ssh = new SSHClient();
  await new Promise((resolve, reject) => {
    ssh.on('ready', resolve).on('error', reject).connect({
      host: env.DB_SSH_HOST, port: Number(env.DB_SSH_PORT || 22), username: env.DB_SSH_USER, password: env.DB_SSH_PASSWORD, readyTimeout: 20000,
    });
  });
  // local TCP forward 127.0.0.1:<random> -> RDS host:port through the bastion
  const server = net.createServer((sock) => {
    ssh.forwardOut('127.0.0.1', 0, env.DB_HOST, Number(env.DB_PORT || 5432), (err, stream) => {
      if (err) { sock.destroy(err); return; }
      sock.pipe(stream).pipe(sock);
      sock.on('error', () => stream.end()); stream.on('error', () => sock.destroy());
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const pg = new PGClient({
    host: '127.0.0.1', port, database: env.DB_NAME || 'bhaskar_app', user: env.DB_USER, password: env.DB_PASSWORD,
    ssl: { rejectUnauthorized: false }, application_name: 'qa-readonly-checks', statement_timeout: 15000, connectionTimeoutMillis: 20000,
  });
  try {
    await pg.connect();
    await pg.query("SET default_transaction_read_only = on; SET statement_timeout = '15s'");
    await pg.query(`SET search_path TO ${pg.escapeIdentifier(env.DB_SCHEMA || 'application')}`);
    const db = {
      tenant,
      raw: async (sql, params = []) => (await pg.query(sql, params)).rows,
      q: async (sql, params = [], t = tenant) => {
        await pg.query('BEGIN READ ONLY');
        try {
          await pg.query("SELECT set_config('app.tenant_id', $1, true)", [t]);
          const r = await pg.query(sql, params);
          await pg.query('COMMIT');
          return r.rows;
        } catch (e) { await pg.query('ROLLBACK').catch(() => {}); throw e; }
      },
    };
    return await fn(db);
  } finally {
    await pg.end().catch(() => {});
    server.close();
    ssh.end();
  }
}

module.exports = { withDb, loadEnv };
