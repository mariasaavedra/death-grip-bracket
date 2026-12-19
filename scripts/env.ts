import { existsSync } from 'node:fs';

/** Loads `.env` (gitignored) into process.env, then returns the D1 database id. Throws if unset. */
export function databaseId(): string {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const id = process.env.D1_DATABASE_ID;
  if (!id) throw new Error('D1_DATABASE_ID is not set. Copy .env.example to .env and fill it in.');
  return id;
}
