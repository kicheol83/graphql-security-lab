import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class Paste {
  @Field(() => ID) id!: string;
  @Field(() => ID) ownerId!: string;
  @Field() title!: string;
  @Field() content!: string;
  @Field() isPublic!: boolean;
  @Field(() => String, { nullable: true }) ipAddress?: string | null;
  @Field(() => String, { nullable: true }) userAgent?: string | null;
}
