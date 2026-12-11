import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { AuthGuard } from '../auth/auth.guard';
import { ImportService } from './import.service';

@Resolver()
export class ImportResolver {
  constructor(private readonly service: ImportService) {}
  @UseGuards(AuthGuard)
  @Mutation(() => String)
  importPreview(@Args('path', { type: () => String }) path: string) { return this.service.preview(path); }
}
