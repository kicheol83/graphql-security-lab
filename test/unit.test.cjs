const { test } = require('node:test');
const assert = require('node:assert/strict');
const { canRead, canReadMetadata } = require('../dist/pastes/pastes.policy');
const { isAllowedPath, simulateUnsafeImport } = require('../dist/import/import.policy');
const alice = { sub: 'a', role: 'USER', username: 'alice' };
const admin = { sub: 'c', role: 'ADMIN', username: 'admin' };
test('객체 소유권 및 공개 범위 검증', () => {
  assert.equal(canRead(alice, {ownerId:'a',isPublic:false}), true);
  assert.equal(canRead(alice, {ownerId:'b',isPublic:false}), false);
  assert.equal(canRead(alice, {ownerId:'b',isPublic:true}), true);
  assert.equal(canRead(admin, {ownerId:'b',isPublic:false}), true);
});
test('민감한 필드는 관리자만 접근', () => {
  assert.equal(canReadMetadata(alice), false);
  assert.equal(canReadMetadata(admin), true);
});
test('가져오기 경로 허용 목록 및 명령어 주입 모형', () => {
  assert.equal(isAllowedPath('/fixture/sample'), true);
  for (const p of ['/fixture/other', 'https://example.com', '/fixture/sample?x=1', '/fixture/sample LAB_MARKER']) assert.equal(isAllowedPath(p), false);
  assert.equal(simulateUnsafeImport('/fixture/sample LAB_MARKER'), 'SIMULATED_UNINTENDED_ACTION');
});
