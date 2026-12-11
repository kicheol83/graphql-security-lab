import type { Actor } from '../auth/actor';
import type { Paste } from './paste.model';

export function canRead(actor: Actor, paste: Pick<Paste, 'ownerId' | 'isPublic'>): boolean {
  return paste.isPublic || paste.ownerId === actor.sub || actor.role === 'ADMIN';
}

export function canReadMetadata(actor: Actor): boolean {
  return actor.role === 'ADMIN';
}
