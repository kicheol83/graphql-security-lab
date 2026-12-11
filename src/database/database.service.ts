import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Pool, PoolClient } from 'pg';
import { databaseUrl } from '../config';
import type { Actor } from '../auth/actor';

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  readonly pool = new Pool({ connectionString: databaseUrl, max: 5 });

  async asActor<T>(actor: Actor, work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    let discard = false;
    try {
      await client.query('BEGIN');
      // 풀 재사용 시 사용자 컨텍스트가 다른 요청으로 유출되지 않도록 트랜잭션에 한정합니다.
      await client.query("SELECT set_config('app.user_id', $1, true), set_config('app.user_role', $2, true)", [actor.sub, actor.role]);
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      try { await client.query('ROLLBACK'); } catch { discard = true; }
      throw error;
    } finally { client.release(discard); }
  }

  async onModuleDestroy() { await this.pool.end(); }
}
