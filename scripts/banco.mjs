// Cuida do banco publicado, a partir deste computador.
//   npm run banco:copiar                 baixa uma copia para a pasta copias/
//   npm run banco:restaurar -- <arquivo> grava uma copia em um banco vazio
//   npm run banco:preparar               aplica migracoes e, se quiser, troca a senha do usuario restrito
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const [command, argument] = process.argv.slice(2);

// O que for digitado nao aparece na tela nem fica no historico do terminal
function askSecret(question) {
  process.stdout.write(question);
  const silent = new Writable({ write: (_chunk, _encoding, done) => done() });
  const prompt = createInterface({ input: process.stdin, output: silent, terminal: true });
  return new Promise(answer => prompt.question('', value => {
    prompt.close();
    process.stdout.write('\n');
    answer(value.trim());
  }));
}

function target() {
  if (command === 'restaurar') return argument ? resolve(argument) : null;
  if (command !== 'copiar') return null;
  mkdirSync(join(ROOT, 'copias'), { recursive: true });
  const moment = new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-');
  return join(ROOT, 'copias', `finflow-${moment}.zip`);
}

const file = target();
if (!['preparar', 'copiar', 'restaurar'].includes(command) || (command === 'restaurar' && !file)) {
  console.error('Uso: npm run banco:copiar | npm run banco:restaurar -- <arquivo.zip> | npm run banco:preparar');
  process.exitCode = 1;
} else {
  const env = { ...process.env };
  env.FINFLOW_DB_OWNER ||= await askSecret('Endereço do banco com o usuário dono (Neon, conexão direta): ');
  if (command === 'preparar') env.FINFLOW_DB_APP_PASSWORD ||= await askSecret('Senha nova para o usuário finflow_app (Enter mantém a atual): ');
  const result = spawnSync('dotnet', ['run', '--project', join('tools', 'Finflow.DbSetup'), '--', command, ...(file ? [file] : [])], {
    cwd: join(ROOT, 'server'),
    stdio: 'inherit',
    env
  });
  process.exitCode = result.status ?? 1;
}
