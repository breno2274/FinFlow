// PostgreSQL de verdade para desenvolver e testar, sem instalar nada no computador.
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';

const CACHE = join(dirname(fileURLToPath(import.meta.url)), '..', 'node_modules', '.cache', 'finflow');

/**
 * Liga o banco e devolve o endereco do usuario dono. Os dados ficam em node_modules/.cache/finflow.
 * `name` separa o banco de desenvolvimento do banco de testes.
 */
export async function startDatabase({ name, port }) {
  const databaseDir = join(CACHE, name);
  const passwordFile = `${databaseDir}.senha`;
  const isNew = !existsSync(join(databaseDir, 'PG_VERSION')) || !existsSync(passwordFile);

  mkdirSync(CACHE, { recursive: true });
  if (isNew) writeFileSync(passwordFile, randomBytes(24).toString('hex'), { mode: 0o600 });
  const password = readFileSync(passwordFile, 'utf8');

  const server = new EmbeddedPostgres({
    databaseDir,
    user: 'finflow_owner',
    password,
    port,
    persistent: true,
    authMethod: 'scram-sha-256',
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    postgresFlags: ['-c', 'listen_addresses=127.0.0.1'],
    onLog: () => {},
    onError: () => {}
  });

  if (isNew) await server.initialise();
  await server.start();
  if (isNew) await server.createDatabase('finflow');

  return {
    ownerUrl: `postgresql://finflow_owner:${password}@127.0.0.1:${port}/finflow`,
    stop: () => server.stop()
  };
}
