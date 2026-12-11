import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { scryptSync, timingSafeEqual } from 'node:crypto';
import { DatabaseService } from '../database/database.service';
import type { Actor } from './actor';

@Injectable()
export class AuthService {
  constructor(private readonly db: DatabaseService, private readonly jwt: JwtService) {}

  async login(username: unknown, password: unknown) {
    if (typeof username !== 'string' || typeof password !== 'string' || username.length > 64 || password.length > 128) throw new UnauthorizedException('Invalid credentials');
    const { rows } = await this.db.pool.query('SELECT id, username, role, password_hash FROM users WHERE username = $1', [username]);
    const user = rows[0];
    const [salt, hash] = (user?.password_hash ?? `dummy:${'00'.repeat(64)}`).split(':');
    const candidate = scryptSync(password, salt, 64);
    const matches = timingSafeEqual(candidate, Buffer.from(hash, 'hex'));
    if (!user || !matches) throw new UnauthorizedException('Invalid credentials');
    const actor: Actor = { sub: user.id, role: user.role, username: user.username };
    return { accessToken: await this.jwt.signAsync(actor), user: actor };
  }

  async verify(header?: string): Promise<Actor> {
    if (!header?.startsWith('Bearer ')) throw new UnauthorizedException('Authentication required');
    try {
      const actor = await this.jwt.verifyAsync<Actor>(header.slice(7), { algorithms: ['HS256'] });
      if (typeof actor.sub !== 'string' || !['USER', 'ADMIN'].includes(actor.role)) throw new Error('Invalid claims');
      return actor;
    } catch { throw new UnauthorizedException('Invalid token'); }
  }
}
