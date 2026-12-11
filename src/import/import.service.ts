import { Injectable } from '@nestjs/common';
import { GraphQLError } from 'graphql';
import { mode, port } from '../config';
import { fixturePath, isAllowedPath, simulateUnsafeImport } from './import.policy';

@Injectable()
export class ImportService {
  async preview(path: string): Promise<string> {
    if (path.length > 256) throw new GraphQLError('Input too long', { extensions: { code: 'BAD_USER_INPUT' } });
    if (mode === 'baseline') return simulateUnsafeImport(path);
    if (!isAllowedPath(path)) throw new GraphQLError('Import path not allowed', { extensions: { code: 'BAD_USER_INPUT' } });
    // 외부 URL과 셸 실행을 허용하지 않고 고정된 로컬 리소스만 요청합니다.
    const response = await fetch(`http://127.0.0.1:${port}${fixturePath}`, { redirect: 'error', signal: AbortSignal.timeout(3000) });
    if (!response.ok) throw new GraphQLError('Import failed');
    return response.text();
  }
}
