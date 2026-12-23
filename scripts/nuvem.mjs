// Cria e publica o Finflow na nuvem usando as contas em que voce entrou neste computador.
//   npm run nuvem:criar          primeira vez: banco, segredos, servidor e site
//   npm run publicar             verifica e publica tudo o que esta na main
//   npm run publicar -- --site   publica so o site e a borda
// Nenhum segredo aparece na tela. Passo a passo em docs/backend/publicacao.md
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PRIVATE = join(ROOT, 'copias');
const STATE = join(PRIVATE, 'criacao-em-andamento.json');
const KEYS = join(PRIVATE, 'chaves-de-cifra.txt');
const NEON = 'neonctl@9.23.0';
const REPOSITORY = 'https://github.com/breno2274/FinFlow';
const API_NAME = 'finflow-api';
const DATABASE = 'finflow';

class PublishError extends Error {}

const say = text => console.log(`• ${text}`);

// As saidas dos programas podem trazer segredos, entao so aparecem com `show`
function run(command, args, { input, env, cwd = ROOT, show = false, canFail = false } = {}) {
  const result = spawnSync(command, args, {
    cwd,
    input,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: show ? 'inherit' : 'pipe',
    // Antivirus que inspecionam conexoes usam um certificado proprio, que so o sistema conhece
    env: { ...process.env, NODE_USE_SYSTEM_CA: '1', WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true', CI: '1', ...env }
  });
  if (result.error || result.status !== 0) {
    if (canFail) return null;
    throw new PublishError(`${args[0] === '/d' ? 'neonctl' : command} ${args.find(arg => /^[a-z]/.test(arg)) ?? ''} falhou.`);
  }
  return result.stdout ?? '';
}

const wrangler = (args, options) => run(process.execPath, [join('node_modules', 'wrangler', 'bin', 'wrangler.js'), ...args], options);

const neon = (args, options) => (process.platform === 'win32'
  ? run(process.env.ComSpec, ['/d', '/s', '/c', 'npx', '--yes', NEON, ...args, '--no-analytics'], options)
  : run('npx', ['--yes', NEON, ...args, '--no-analytics'], options));

// Num terminal aberto antes da instalacao o programa ainda nao e encontrado; RENDER_CLI diz onde ele esta
const render = (args, options) => run(process.env.RENDER_CLI ?? 'render', [...args, '--output', 'json', '--confirm'], options);

function requireSignIns() {
  const missing = [
    [wrangler(['whoami', '--json'], { canFail: true }), 'Cloudflare: npx wrangler login --scopes account:read user:read workers:write workers_scripts:write'],
    [neon(['me', '--output', 'json'], { canFail: true }), `Neon: npx ${NEON} auth`],
    [render(['whoami'], { canFail: true }), 'Render: render login']
  ].filter(([answer]) => !answer).map(([, how]) => how);
  if (missing.length > 0) throw new PublishError(`Falta entrar em:\n  ${missing.join('\n  ')}`);
}

// --- Neon

function findProject(org) {
  const answer = JSON.parse(neon(['projects', 'list', ...org, '--output', 'json']));
  const projects = Array.isArray(answer) ? answer : [...(answer.projects ?? []), ...(answer.shared ?? [])];
  return projects.find(project => project.name === DATABASE)?.id;
}

function organization() {
  const answer = neon(['orgs', 'list', '--output', 'json'], { canFail: true });
  const list = answer ? JSON.parse(answer) : [];
  const [first] = Array.isArray(list) ? list : list.organizations ?? [];
  return first ? ['--org-id', first.id] : [];
}

function ownerAddress() {
  const org = organization();
  const project = findProject(org);
  if (!project) throw new PublishError('O projeto finflow não existe no Neon. Rode: npm run nuvem:criar');
  return neon(['connection-string', '--project-id', project, '--database-name', DATABASE, '--role-name', `${DATABASE}_owner`]).trim();
}

function createDatabase() {
  const org = organization();
  if (!findProject(org)) {
    // A mesma regiao do servidor. O nome do usuario dono vem do nome do banco
    neon(['projects', 'create', '--name', DATABASE, '--database', DATABASE, '--region-id', 'aws-us-east-1', '--no-secrets', ...org, '--output', 'json']);
  }
  return ownerAddress();
}

function prepareDatabase(owner, appPassword = '') {
  run('dotnet', ['run', '--project', join('tools', 'Finflow.DbSetup'), '--', 'preparar'], {
    cwd: join(ROOT, 'server'),
    env: { FINFLOW_DB_OWNER: owner, FINFLOW_DB_APP_PASSWORD: appPassword }
  });
}

// --- Render

function findService() {
  const answer = JSON.parse(render(['services', 'list']) || '[]');
  const service = (Array.isArray(answer) ? answer : []).map(item => item.service ?? item).find(item => item.name === API_NAME);
  return service && { id: service.id, address: service.serviceDetails?.url };
}

function createService(variables) {
  const existing = findService();
  if (existing) return existing;
  render([
    'services', 'create',
    '--name', API_NAME, '--type', 'web_service', '--runtime', 'docker',
    '--repo', REPOSITORY, '--branch', 'main', '--root-directory', 'server',
    '--region', 'virginia', '--plan', 'free',
    '--health-check-path', '/health',
    // Quem publica e este script, depois da verificacao e das migracoes
    '--auto-deploy=false',
    ...Object.entries(variables).flatMap(([name, value]) => ['--env-var', `${name}=${value}`])
  ]);
  return findService();
}

// --- Cloudflare

function deploySite() {
  const output = wrangler(['deploy'], { env: { NO_COLOR: '1' } });
  const [address] = /https:\/\/finflow\.[a-z0-9-]+\.workers\.dev/.exec(output) ?? [];
  if (!address) throw new PublishError('O Cloudflare não informou o endereço. Abra "Workers & Pages" no painel uma vez e tente de novo.');
  return address;
}

function buildSite() {
  run(process.execPath, [join('node_modules', 'typescript', 'bin', 'tsc')]);
  run(process.execPath, [join('node_modules', 'vite', 'bin', 'vite.js'), 'build']);
}

async function waitForApi(site, minutes) {
  const deadline = Date.now() + minutes * 60_000;
  while (Date.now() < deadline) {
    const answer = await fetch(`${site}/api/status`).catch(() => null);
    if (answer?.status === 204) return;
    await new Promise(resolve => setTimeout(resolve, 10_000));
  }
  throw new PublishError('O servidor ainda não respondeu. Veja o andamento no painel do Render.');
}

// --- Comandos

function requirePublishedMain() {
  run('git', ['fetch', '--quiet', 'origin', 'main']);
  const isClean = run('git', ['status', '--porcelain']).trim() === '';
  const [head, published] = ['HEAD', 'origin/main'].map(ref => run('git', ['rev-parse', ref]).trim());
  if (!isClean || head !== published) {
    throw new PublishError('Publique a partir da main, sem mudanças pendentes e já enviada ao GitHub.');
  }
  return head;
}

// O que ja foi sorteado fica guardado ate o fim: se algo falhar no meio, a nova tentativa usa os mesmos valores
function creationSecrets() {
  mkdirSync(PRIVATE, { recursive: true });
  if (!existsSync(STATE)) {
    writeFileSync(STATE, JSON.stringify({
      appPassword: randomBytes(32).toString('hex'),
      encryptionKey: randomBytes(32).toString('base64'),
      emailKey: randomBytes(32).toString('base64'),
      edgeSecret: randomBytes(32).toString('hex')
    }), { mode: 0o600 });
  }
  return JSON.parse(readFileSync(STATE, 'utf8'));
}

async function create() {
  requirePublishedMain();
  requireSignIns();
  if (findService() && !existsSync(STATE)) throw new PublishError('O servidor já existe. Para atualizar, use: npm run publicar');
  const secrets = creationSecrets();

  say('Guardando as chaves de cifra em copias/chaves-de-cifra.txt');
  writeFileSync(KEYS, [
    'Chaves que abrem os textos do banco do Finflow. Sem elas, uma copia do banco nao serve.',
    'Guarde em um gerenciador de senhas e apague este arquivo.', '',
    `Encryption__Keys__1=${secrets.encryptionKey}`,
    `Encryption__EmailKey=${secrets.emailKey}`, ''
  ].join('\n'), { mode: 0o600 });

  say('Criando o banco no Neon');
  const owner = createDatabase();
  prepareDatabase(owner, secrets.appPassword);

  say('Publicando o site no Cloudflare');
  buildSite();
  const site = deploySite();

  say('Criando o servidor no Render');
  const address = new URL(owner);
  address.username = 'finflow_app';
  address.password = secrets.appPassword;
  const service = createService({
    Database__Url: address.href,
    Encryption__Keys__1: secrets.encryptionKey,
    Encryption__EmailKey: secrets.emailKey,
    Edge__Secret: secrets.edgeSecret,
    Site__Origin: site
  });
  if (!service?.address) throw new PublishError('O Render criou o servidor, mas não informou o endereço. Rode de novo.');

  say('Ligando o site ao servidor');
  wrangler(['secret', 'bulk'], { input: JSON.stringify({ API_ORIGIN: service.address, EDGE_SECRET: secrets.edgeSecret }) });

  say('Esperando o servidor ficar pronto (a primeira montagem leva alguns minutos)');
  await waitForApi(site, 9);
  rmSync(STATE);
  say(`No ar: ${site}`);
}

async function publish(onlySite) {
  const commit = requirePublishedMain();
  requireSignIns();

  say('Verificando');
  run(process.execPath, [join('scripts', 'verificar.mjs')], { show: true });

  if (!onlySite) {
    say('Aplicando migrações no banco');
    prepareDatabase(ownerAddress());

    say('Publicando o servidor');
    const service = findService();
    if (!service) throw new PublishError('O servidor não existe no Render. Rode: npm run nuvem:criar');
    render(['deploys', 'create', service.id, '--commit', commit, '--wait']);
  }

  say('Publicando o site');
  buildSite();
  const site = deploySite();
  await waitForApi(site, 2);
  say(`No ar: ${site}`);
}

try {
  const [command, option] = process.argv.slice(2);
  if (command === 'criar') await create();
  else if (command === 'publicar') await publish(option === '--site');
  else throw new PublishError('Uso: npm run nuvem:criar | npm run publicar [-- --site]');
} catch (error) {
  // Erros inesperados podem carregar a saida de um programa; so os escritos aqui sao mostrados
  console.error(error instanceof PublishError ? error.message : `Falhou: ${error.name}`);
  process.exitCode = 1;
}
