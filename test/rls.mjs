import 'dotenv/config';
import assert from 'node:assert/strict';
import pg from 'pg';
import { mkdir, writeFile } from 'node:fs/promises';
const pool = new pg.Pool({connectionString:process.env.DATABASE_URL || 'postgresql://lab_app:lab_app_password@127.0.0.1:55432/graphql_lab',max:1});
const evidence = [];
const client = await pool.connect();
try {
  const {rows:[role]} = await client.query("SELECT current_user AS role, rolsuper, rolbypassrls, row_security_active('pastes'::regclass) AS active FROM pg_roles WHERE rolname=current_user");
  assert.equal(role.role,'lab_app'); assert.equal(role.rolsuper,false); assert.equal(role.rolbypassrls,false); assert.equal(role.active,true);
  evidence.push({role});
  async function check(label,id,role,expected) {
    await client.query('BEGIN');
    try {
      if(id) await client.query("SELECT set_config('app.user_id',$1,true),set_config('app.user_role',$2,true)",[id,role]);
      const {rows} = await client.query('SELECT title FROM pastes ORDER BY title');
      const actual = rows.map(r=>r.title); evidence.push({label,actual});
      console.log(label,actual); assert.deepEqual(actual,expected);
    } finally {await client.query('ROLLBACK');}
  }
  await check('Alice','00000000-0000-4000-8000-000000000001','USER',['Alice private','Bob public']);
  await check('No context after Alice',null,null,['Bob public']);
  await check('Bob','00000000-0000-4000-8000-000000000002','USER',['Bob private','Bob public']);
  await check('Admin','00000000-0000-4000-8000-000000000003','ADMIN',['Alice private','Bob private','Bob public']);
  await check('No context after Admin',null,null,['Bob public']);
  console.log('[PASS] RLS');
} finally {client.release();await pool.end();await mkdir('evidence',{recursive:true});await writeFile('evidence/rls.json',JSON.stringify(evidence,null,2));}
