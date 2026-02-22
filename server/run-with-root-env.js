/**
 * Loads root .env and runs a command with those env vars.
 * Usage: node run-with-root-env.js "npx prisma db push"
 *        node run-with-root-env.js "node seed.js"
 */
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const cmd = process.argv.slice(2).join(' ');
if (!cmd) {
  console.error('Usage: node run-with-root-env.js "<command>"');
  process.exit(1);
}
execSync(cmd, { stdio: 'inherit', env: process.env, shell: true });
