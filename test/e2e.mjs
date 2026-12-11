import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { mkdir, writeFile } from 'node:fs/promises';
const alicePrivate = '10000000-0000-4000-8000-000000000001';
const bobPrivate = '10000000-0000-4000-8000-000000000002';
const bobPublic = '10000000-0000-4000-8000-000000000003';
const evidence = [];
async function run(mode, port) {
  const base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ['dist/main.js'], { env: { ...process.env, LAB_MODE: mode, PORT: String(port) }, stdio: 'inherit' });
  const exited = new Promise(resolve => child.once('exit', resolve));
  try {
    let ready = false;
    for (let i = 0; i < 80; i++) {
      if (child.exitCode !== null) break;
      try { const r = await fetch(`${base}/health`, {signal: AbortSignal.timeout(500)}); if (r.ok && (await r.json()).mode === mode) { ready = true; break; } } catch {}
      await delay(250);
    }
    assert.ok(ready, 'Server unavailable; verify Docker, credentials and ports 3101/3102');
    async function login(username) {
      const r = await fetch(`${base}/auth/login`, {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username,password:`${username}-lab-password`})});
      assert.equal(r.status,200); return (await r.json()).accessToken;
    }
    const alice = await login('alice'), bob = await login('bob'), admin = await login('admin');
    async function gql(name, query, variables = {}, token) {
      const r = await fetch(`${base}/graphql`, {method:'POST',headers:{'content-type':'application/json', ...(token ? {authorization:`Bearer ${token}`} : {})},body:JSON.stringify({query,variables})});
      const body = await r.json();
      evidence.push({mode, name, query, variables, status:r.status, body});
      console.log(`[${mode}] ${name}: HTTP ${r.status} ${JSON.stringify(body)}`);
      return body;
    }
    const baseline = mode === 'baseline';
    const schema = await gql('introspection', '{ __schema { queryType { name } } }', {}, alice);
    assert.equal(Boolean(schema.data?.__schema), baseline);
    const q = 'query Read($id: ID!) { paste(id: $id) { id title isPublic ipAddress userAgent } }';
    assert.equal((await gql('own private',q,{id:alicePrivate},alice)).data.paste.id,alicePrivate);
    assert.equal((await gql('other private',q,{id:bobPrivate},alice)).data.paste?.id ?? null,baseline ? bobPrivate : null);
    assert.equal((await gql('reverse private',q,{id:alicePrivate},bob)).data.paste?.id ?? null,baseline ? alicePrivate : null);
    const publicResult = (await gql('public metadata',q,{id:bobPublic},alice)).data.paste;
    assert.equal(publicResult.id,bobPublic); assert.equal(publicResult.ipAddress,baseline ? '192.0.2.20' : null);
    assert.equal(publicResult.userAgent,baseline ? 'LabBrowser/Bob' : null);
    assert.equal((await gql('admin metadata',q,{id:bobPrivate},admin)).data.paste.ipAddress,'192.0.2.20');
    assert.ok((await gql('unauthenticated',q,{id:bobPublic})).errors?.length);
    assert.ok((await gql('invalid token',q,{id:bobPublic},'invalid')).errors?.length);
    const m = 'mutation Preview($path: String!) { importPreview(path: $path) }';
    assert.equal((await gql('normal import',m,{path:'/fixture/sample'},alice)).data.importPreview,baseline ? 'SIMULATED_IMPORT' : 'LOCAL_FIXTURE_OK');
    const abnormal = await gql('command boundary model',m,{path:'/fixture/sample LAB_MARKER'},alice);
    if (baseline) assert.equal(abnormal.data.importPreview,'SIMULATED_UNINTENDED_ACTION');
    else assert.ok(abnormal.errors?.some(e=>e.extensions?.code==='BAD_USER_INPUT'));
    console.log(`[PASS] ${mode}`);
  } finally { if(child.exitCode === null) {child.kill(); await Promise.race([exited,delay(2000)]);} }
}
try { await run('baseline',3101); await run('secure',3102); }
finally { await mkdir('evidence',{recursive:true}); await writeFile('evidence/e2e.json',JSON.stringify(evidence,null,2)); }
