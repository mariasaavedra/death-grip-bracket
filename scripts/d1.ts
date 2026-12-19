import { spawnSync } from 'node:child_process';
import { databaseId } from './env.ts';

// `node scripts/d1.ts migrations apply --local ...` -> `cf d1 migrations apply <id> --local ...`
const args = process.argv.slice(2);
const firstFlag = args.findIndex((a) => a.startsWith('-'));
const at = firstFlag === -1 ? args.length : firstFlag;
const full = ['cf', 'd1', ...args.slice(0, at), databaseId(), ...args.slice(at)];
const { status } = spawnSync('npx', full, { stdio: 'inherit', env: { ...process.env, NODE_USE_SYSTEM_CA: '1' } });
process.exit(status ?? 1);
