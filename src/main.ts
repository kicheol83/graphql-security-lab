import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DatabaseService } from './database/database.service';
import { mode, port } from './config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  try {
    await app.get(DatabaseService).pool.query('SELECT 1');
    await app.listen(port, '127.0.0.1');
    console.log(`[${mode}] http://127.0.0.1:${port}/graphql`);
  } catch (error) { await app.close(); throw error; }
}
bootstrap().catch(error => { console.error(error); process.exitCode = 1; });
