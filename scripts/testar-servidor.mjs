// Liga o PostgreSQL de testes, roda os testes em C# contra ele e desliga.
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startDatabase } from './banco-local.mjs';

const server = join(dirname(fileURLToPath(import.meta.url)), '..', 'server');
const database = process.env.FINFLOW_TEST_DB
  ? { ownerUrl: process.env.FINFLOW_TEST_DB, stop: async () => {} }
  : await startDatabase({ name: 'testes', port: 54330 });

let status = 1;
try {
  const result = spawnSync('dotnet', ['test', '--solution', 'Finflow.slnx', ...process.argv.slice(2)], {
    cwd: server,
    stdio: 'inherit',
    env: { ...process.env, FINFLOW_TEST_DB: database.ownerUrl }
  });
  status = result.status ?? 1;
} finally {
  await database.stop();
}
process.exitCode = status;
