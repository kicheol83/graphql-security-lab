import type { Paste } from './paste.model';

// 취약 상태 비교는 고정된 가상 데이터만 사용합니다.
export const fixtures: readonly Paste[] = [
  { id: '10000000-0000-4000-8000-000000000001', ownerId: '00000000-0000-4000-8000-000000000001', title: 'Alice private', content: 'Synthetic Alice private note', isPublic: false, ipAddress: '192.0.2.10', userAgent: 'LabBrowser/Alice' },
  { id: '10000000-0000-4000-8000-000000000002', ownerId: '00000000-0000-4000-8000-000000000002', title: 'Bob private', content: 'Synthetic Bob private note', isPublic: false, ipAddress: '192.0.2.20', userAgent: 'LabBrowser/Bob' },
  { id: '10000000-0000-4000-8000-000000000003', ownerId: '00000000-0000-4000-8000-000000000002', title: 'Bob public', content: 'Synthetic public note', isPublic: true, ipAddress: '192.0.2.20', userAgent: 'LabBrowser/Bob' },
];
