import { Controller, Get, Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { JwtModule } from '@nestjs/jwt';
import { ApolloServerPluginLandingPageDisabled } from '@apollo/server/plugin/disabled';
import { mode, jwtSecret } from './config';
import { DatabaseService } from './database/database.service';
import { AuthController } from './auth/auth.controller';
import { AuthService } from './auth/auth.service';
import { AuthGuard } from './auth/auth.guard';
import { PastesRepository } from './pastes/pastes.repository';
import { PastesService } from './pastes/pastes.service';
import { PastesResolver } from './pastes/pastes.resolver';
import { ImportResolver } from './import/import.resolver';
import { ImportService } from './import/import.service';
import { FixtureController } from './import/fixture.controller';

@Controller()
class HealthController {
  @Get('health') health() { return { ok: true, mode }; }
}

@Module({
  imports: [
    JwtModule.register({ secret: jwtSecret, signOptions: { algorithm: 'HS256', expiresIn: '1h' } }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver, autoSchemaFile: true, sortSchema: true,
      introspection: mode === 'baseline', playground: false,
      plugins: [ApolloServerPluginLandingPageDisabled()],
      includeStacktraceInErrorResponses: false,
      fieldResolverEnhancers: ['guards'],
      context: ({ req }: { req: unknown }) => ({ req }),
    }),
  ],
  controllers: [HealthController, AuthController, FixtureController],
  providers: [DatabaseService, AuthService, AuthGuard, PastesRepository, PastesService, PastesResolver, ImportService, ImportResolver],
})
export class AppModule {}
