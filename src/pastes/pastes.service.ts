import { Injectable } from '@nestjs/common';
import { GraphQLError } from 'graphql';
import { mode } from '../config';
import type { Actor } from '../auth/actor';
import { fixtures } from './fixtures';
import { PastesRepository } from './pastes.repository';
import { canRead, canReadMetadata } from './pastes.policy';
import type { Paste } from './paste.model';

@Injectable()
export class PastesService {
  constructor(private readonly repository: PastesRepository) {}

  async findOne(actor: Actor, id: string): Promise<Paste | null> {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) throw new GraphQLError('Invalid UUID', { extensions: { code: 'BAD_USER_INPUT' } });
    if (mode === 'baseline') return fixtures.find(p => p.id === id) ?? null;
    const [paste] = await this.repository.findVisible(actor, id);
    return paste && canRead(actor, paste) ? paste : null;
  }

  async findAll(actor: Actor): Promise<Paste[]> {
    if (mode === 'baseline') return fixtures.filter(p => p.isPublic);
    return this.repository.findVisible(actor);
  }

  async metadata(actor: Actor, paste: Paste, field: 'ipAddress' | 'userAgent'): Promise<string | null> {
    if (mode === 'baseline') return paste[field] ?? null;
    // 객체 접근 권한과 필드 접근 권한은 별도로 검사합니다.
    if (!canRead(actor, paste) || !canReadMetadata(actor)) return null;
    const metadata = await this.repository.metadata(actor, paste.id);
    return metadata?.[field] ?? null;
  }
}
