// Verificacao completa: tipos, testes, build, borda, dependencias vulneraveis e segredos.
// Uso: npm run verificar. O que nao depende um do outro roda ao mesmo tempo.
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SERVER = join(ROOT, 'server');
const bin = (...parts) => join(ROOT, 'node_modules', ...parts);

function run(command, args, cwd = ROOT) {
  return new Promise(resolve => {
    // Antivirus que inspecionam conexoes usam um certificado proprio, que so o sistema conhece
    const env = { ...process.env, NODE_USE_SYSTEM_CA: '1', WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true' };
    const child = spawn(command, args, { cwd, env });
    let output = '';
    child.stdout.on('data', chunk => { output += chunk; });
    child.stderr.on('data', chunk => { output += chunk; });
    child.on('error', error => resolve({ ok: false, output: error.message }));
    child.on('close', code => resolve({ ok: code === 0, output }));
  });
}

const node = (script, ...args) => run(process.execPath, [script, ...args]);

// O npm no Windows e um script de lote, que so abre pelo interpretador de comandos
const npm = (...args) => (process.platform === 'win32'
  ? run(process.env.ComSpec, ['/d', '/s', '/c', 'npm', ...args])
  : run('npm', args));

// O comando do .NET termina com sucesso mesmo quando acha problema, entao o relatorio precisa ser lido
async function vulnerablePackages() {
  const result = await run('dotnet', ['list', 'Finflow.slnx', 'package', '--vulnerable', '--include-transitive', '--format', 'json'], SERVER);
  if (!result.ok) return result;
  const report = JSON.parse(result.output.slice(result.output.indexOf('{')));
  const problems = (report.projects ?? []).flatMap(project => (project.frameworks ?? []).map(() => project.path));
  // Sem conseguir consultar a lista, reprova: na duvida, nao passa
  const failures = (report.problems ?? []).map(problem => problem.text);
  return { ok: problems.length === 0 && failures.length === 0, output: [...problems, ...failures].join('\n') };
}

const SECRETS = [
  ['chave privada', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['endereco de banco com senha', /postgres(ql)?:\/\/[^\s:'"`$]+:(?!x@)[^\s@'"`$]+@/],
  ['senha do Neon', /\bnpg_[A-Za-z0-9]{8,}/],
  ['chave do Render', /\brnd_[A-Za-z0-9]{16,}/],
  ['token do GitHub', /\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})/],
  ['chave da AWS', /\bAKIA[A-Z0-9]{16}\b/],
  ['chave de 256 bits em base64', /(?<![A-Za-z0-9+/=])[A-Za-z0-9+/]{43}=(?!=)/],
  ['segredo em hexadecimal', /(?<![A-Fa-f0-9])[A-Fa-f0-9]{48,}(?![A-Fa-f0-9])/]
];

function findSecrets() {
  const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' })
    .split('\n')
    .filter(file => file && !/package(s\.lock|-lock)\.json$|\.(png|woff2)$/.test(file));
  const found = [];
  for (const file of files) {
    const path = join(ROOT, file);
    if (!statSync(path, { throwIfNoEntry: false })?.isFile()) continue;
    readFileSync(path, 'utf8').split('\n').forEach((line, i) => {
      // Mostra onde esta e do que se trata, nunca o segredo
      for (const [name, pattern] of SECRETS) if (pattern.test(line)) found.push(`${file}:${i + 1} parece ter ${name}`);
    });
  }
  return { ok: found.length === 0, output: found.join('\n') };
}

const checks = {
  'Segredos no código': findSecrets,
  'Tipos e build do site': async () => {
    const types = await node(bin('typescript', 'bin', 'tsc'));
    if (!types.ok) return types;
    const build = await node(bin('vite', 'bin', 'vite.js'), 'build');
    return build.ok ? node(bin('wrangler', 'bin', 'wrangler.js'), 'deploy', '--dry-run', '--outdir', bin('.cache', 'finflow', 'borda')) : build;
  },
  'Testes do site e da borda': () => node(bin('vitest', 'vitest.mjs'), 'run'),
  'Pacotes npm vulneráveis': () => npm('audit', '--audit-level=low'),
  'Servidor: testes e pacotes': async () => {
    const tests = await node(join('scripts', 'testar-servidor.mjs'));
    return tests.ok ? vulnerablePackages() : tests;
  }
};

const results = await Promise.all(Object.entries(checks).map(async ([name, check]) => {
  const result = await Promise.resolve().then(check).catch(error => ({ ok: false, output: error.message }));
  console.log(`${result.ok ? 'ok    ' : 'FALHOU'}  ${name}`);
  return { name, ...result };
}));

for (const { name, ok, output } of results) if (!ok) console.error(`\n=== ${name}\n${output.trim()}`);
process.exitCode = results.every(result => result.ok) ? 0 : 1;
