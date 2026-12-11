import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { AuthService } from './auth.service';
import type { LabContext } from './actor';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}
  async canActivate(context: ExecutionContext) {
    const { req } = GqlExecutionContext.create(context).getContext<LabContext>();
    req.actor = await this.auth.verify(req.headers.authorization);
    return true;
  }
}
