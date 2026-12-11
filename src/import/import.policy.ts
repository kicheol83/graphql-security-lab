export const fixturePath = '/fixture/sample';
export function isAllowedPath(path: string): boolean { return path === fixturePath; }

// 실제 셸 실행 없이 데이터와 명령의 경계 위반을 재현하는 모델입니다.
export function simulateUnsafeImport(path: string): string {
  return path.includes('LAB_MARKER') ? 'SIMULATED_UNINTENDED_ACTION' : 'SIMULATED_IMPORT';
}
