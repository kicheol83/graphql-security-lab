import 'dotenv/config';
import { randomBytes } from 'node:crypto';

export const mode = process.env.LAB_MODE === 'baseline' ? 'baseline' : 'secure';
export const port = Number(process.env.PORT || 3000);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('잘못된 PORT');
export const jwtSecret = process.env.JWT_SECRET || randomBytes(32).toString('hex');
export const databaseUrl = process.env.DATABASE_URL || 'postgresql://lab_app:lab_app_password@127.0.0.1:55432/graphql_lab';
