// Ambiente completo nesta maquina: banco, API em C# e site. Ctrl+C encerra tudo.
// npm run dev        site com atualizacao instantanea
// npm run dev:borda  site compilado atras da borda do Cloudflare, igual ao que vai para o ar
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startDatabase } from './banco-local.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SERVER = join(ROOT, 'server');
const SECRETS = join(ROOT, 'node_modules', '.cache', 'finflow', 'segredos-locais.json');
const API = 'http://127.0.0.1:5080';
const withEdge = process.argv.includes('--borda');

// Segredos sorteados na primeira vez e usados so aqui. Os de producao vivem nos provedores
function localSecrets() {
  if (!existsSync(SECRETS)) {
    mkdirSync(dirname(SECRETS), { recursive: true });
    writeFileSync(SECRETS, JSON.stringify({
      appPassword: randomBytes(24).toString('hex'),
      encryptionKey: randomBytes(32).toString('base64'),
      emailKey: randomBytes(32).toString('base64'),
      edgeSecret: randomBytes(32).toString('hex')
    }), { mode: 0o600 });
  }
  return JSON.parse(readFileSync(SECRETS, 'utf8'));
}

function run(command, args, env, cwd = SERVER) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', env: { ...process.env, ...env } });
  if (result.status !== 0) throw new Error(`${command} ${args[0]} falhou`);
}

const secrets = localSecrets();
const database = await startDatabase({ name: 'desenvolvimento', port: 54329 });
const children = [];

async function stop(code) {
  children.forEach(child => child.kill());
  await database.stop();
  process.exitCode = code;
}

try {
  run('dotnet', ['build', 'Finflow.slnx', '--verbosity', 'quiet', '--nologo']);
  run('dotnet', ['run', '--no-build', '--project', 'tools/Finflow.DbSetup', 'preparar'], {
    FINFLOW_DB_OWNER: database.ownerUrl,
    FINFLOW_DB_APP_PASSWORD: secrets.appPassword
  });

  const appUrl = new URL(database.ownerUrl);
  appUrl.username = 'finflow_app';
  appUrl.password = secrets.appPassword;

  const vite = join('node_modules', 'vite', 'bin', 'vite.js');
  if (withEdge) run(process.execPath, [vite, 'build'], {}, ROOT);
  const siteCommand = withEdge
    ? [
        join('node_modules', 'wrangler', 'bin', 'wrangler.js'), 'dev', '--port', '5173', '--show-interactive-dev-session=false',
        '--var', `API_ORIGIN:${API}`, '--var', `EDGE_SECRET:${secrets.edgeSecret}`
      ]
    : [vite, ...process.argv.slice(2).filter(option => option === '--open')];

  children.push(
    // A pasta de trabalho e a do programa: e nela que ele procura o appsettings.json
    spawn('dotnet', ['Finflow.Api.dll'], {
      cwd: join(SERVER, 'src', 'Finflow.Api', 'bin', 'Debug', 'net10.0'),
      stdio: 'inherit',
      env: {
        ...process.env,
        ASPNETCORE_URLS: API,
        Database__Url: appUrl.href,
        Encryption__Keys__1: secrets.encryptionKey,
        Encryption__EmailKey: secrets.emailKey,
        Edge__Secret: secrets.edgeSecret,
        Site__Origin: 'http://localhost:5173'
      }
    }),
    spawn(process.execPath, siteCommand, {
      cwd: ROOT,
      stdio: 'inherit',
      env: { ...process.env, FINFLOW_API: API, FINFLOW_EDGE_SECRET: secrets.edgeSecret }
    })
  );

  children.forEach(child => child.once('exit', () => stop(1)));
  process.once('SIGINT', () => stop(0));
  process.once('SIGTERM', () => stop(0));
} catch (error) {
  console.error(error.message);
  await stop(1);
}
