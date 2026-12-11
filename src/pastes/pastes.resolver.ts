import { UseGuards } from '@nestjs/common';
import { Args, Context, ID, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { AuthGuard } from '../auth/auth.guard';
import type { LabContext } from '../auth/actor';
import { Paste } from './paste.model';
import { PastesService } from './pastes.service';

@Resolver(() => Paste)
@UseGuards(AuthGuard)
export class PastesResolver {
  constructor(private readonly service: PastesService) {}

  @Query(() => Paste, { nullable: true })
  paste(@Args('id', { type: () => ID }) id: string, @Context() ctx: LabContext) {
    return this.service.findOne(ctx.req.actor!, id);
  }

  @Query(() => [Paste])
  pastes(@Context() ctx: LabContext) { return this.service.findAll(ctx.req.actor!); }

  @ResolveField(() => String, { nullable: true })
  ipAddress(@Parent() paste: Paste, @Context() ctx: LabContext) {
    return this.service.metadata(ctx.req.actor!, paste, 'ipAddress');
  }

  @ResolveField(() => String, { nullable: true })
  userAgent(@Parent() paste: Paste, @Context() ctx: LabContext) {
    return this.service.metadata(ctx.req.actor!, paste, 'userAgent');
  }
}
