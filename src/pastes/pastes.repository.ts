import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import type { Actor } from '../auth/actor';
import type { Paste } from './paste.model';

@Injectable()
export class PastesRepository {
  constructor(private readonly db: DatabaseService) {}

  async findVisible(actor: Actor, id?: string): Promise<Paste[]> {
    return this.db.asActor(actor, async (client) => {
      const { rows } = await client.query<Paste>(`
        SELECT id, owner_id AS "ownerId", title, content, is_public AS "isPublic"
        FROM pastes
        WHERE ($1::uuid IS NULL OR id = $1::uuid)
          AND (is_public OR owner_id = $2::uuid OR $3 = 'ADMIN')
        ORDER BY id`, [id ?? null, actor.sub, actor.role]);
      return rows;
    });
  }

  async metadata(actor: Actor, id: string) {
    return this.db.asActor(actor, async (client) => {
      const { rows } = await client.query<{ ipAddress: string; userAgent: string }>(`
        SELECT host(ip_address) AS "ipAddress", user_agent AS "userAgent"
        FROM pastes WHERE id = $1::uuid AND $2 = 'ADMIN'`, [id, actor.role]);
      return rows[0] ?? null;
    });
  }
}
