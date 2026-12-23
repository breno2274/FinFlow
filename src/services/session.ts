// Entrada, saida e recuperacao da conta. Quem entra continua conectado neste navegador ate sair

import { useSyncExternalStore } from 'react';
import { Theme } from '../types';
import { applyTheme } from '../utils/theme';
import { ApiData, readData } from './accountApi';
import { onSignedOut, request, wakeServer } from './api';
import { describeError } from './errors';
import { closeData, markRecoveryCode, openData } from './storage';

export interface Session {
  status: 'closed' | 'opening' | 'open' | 'failed';
  // Recado para a proxima tela, como o motivo de a pessoa ter voltado para a entrada
  notice: string | null;
}

// So a informacao de que ha uma conta aberta fica ao alcance do site. O que da acesso a ela e um cookie que
// nem este codigo consegue ler, e os dados nunca sao guardados no navegador
const SAVED_KEY = 'finflow_mode';
const SAVED = 'account';

let session: Session = { status: 'closed', notice: null };
const listeners = new Set<() => void>();

function setSession(next: Session): void {
  session = next;
  listeners.forEach(listener => listener());
}

export const getSession = (): Session => session;

export function useSession(): Session {
  return useSyncExternalStore(
    listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSession
  );
}

export function hasSavedSession(): boolean {
  try {
    return localStorage.getItem(SAVED_KEY) === SAVED;
  } catch {
    return session.status === 'open';
  }
}

function open(data: ApiData): void {
  openData(readData(data));
  applyTheme(data.profile.theme);
  try {
    localStorage.setItem(SAVED_KEY, SAVED);
    // Exemplos que versoes antigas do site deixavam guardados
    localStorage.removeItem('finflow_demo');
  } catch {
    // Sem armazenamento o cookie continua valendo; so o atalho da pagina inicial nao aparece
  }
  setSession({ status: 'open', notice: null });
}

function close(notice: string | null = null): void {
  closeData();
  try {
    localStorage.removeItem(SAVED_KEY);
  } catch {
    // Nada foi guardado
  }
  setSession({ status: 'closed', notice });
}

onSignedOut(() => {
  if (session.status === 'closed') return;
  close(hasSavedSession()
    ? 'Seu acesso terminou. Entre de novo para continuar.'
    : 'Entre na sua conta ou crie uma para usar o Finflow.');
});

// Abre a conta de quem ja tinha entrado. Pergunta ao servidor mesmo sem sinal de conta aberta, porque alguns
// navegadores apagam os dados do site depois de uma semana, mas mantem o cookie
export async function resumeSession(): Promise<void> {
  if (session.status === 'open' || session.status === 'opening') return;
  setSession({ status: 'opening', notice: null });
  try {
    open(await request<ApiData>('GET', '/data', { isRepeatable: true }));
  } catch (error) {
    // Se nao havia conta aberta, o aviso acima ja fechou tudo
    if (getSession().status === 'opening') setSession({ status: 'failed', notice: describeError(error) });
  }
}

// O mesmo, sem aviso na tela: usado na entrada, enquanto a pessoa ja pode ir digitando
export async function resumeQuietly(): Promise<void> {
  try {
    const data = await request<ApiData>('GET', '/data', { isQuiet: true });
    if (session.status === 'closed') open(data);
  } catch {
    // Sem conta aberta, a pessoa entra normalmente
  }
}

export async function signIn(email: string, password: string): Promise<void> {
  open(await request<ApiData>('POST', '/account/login', { body: { email, password }, isRepeatable: true }));
}

export interface SignUpValues {
  name: string;
  email: string;
  password: string;
  theme: Theme;
}

interface CodeAnswer {
  recoveryCode: string;
}

// Devolve o codigo de recuperacao, que aparece uma unica vez
export async function signUp(values: SignUpValues): Promise<string> {
  await wakeServer();
  const answer = await request<CodeAnswer & { data: ApiData }>('POST', '/account/register', { body: values });
  open(answer.data);
  return answer.recoveryCode;
}

// Troca a senha esquecida e devolve o codigo seguinte. A pessoa entra depois com a senha nova
export async function recoverAccount(email: string, code: string, newPassword: string): Promise<string> {
  await wakeServer();
  const { recoveryCode } = await request<CodeAnswer>('POST', '/account/recover', { body: { email, code, newPassword } });
  close('Senha trocada. Entre com a senha nova.');
  return recoveryCode;
}

export async function createRecoveryCode(password: string): Promise<string> {
  const { recoveryCode } = await request<CodeAnswer>('POST', '/account/recovery-code', { body: { password } });
  markRecoveryCode();
  return recoveryCode;
}

export async function signOut(everywhere = false): Promise<void> {
  await request('POST', everywhere ? '/account/logout-all' : '/account/logout');
  close();
}

export function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  return request('POST', '/account/password', { body: { currentPassword, newPassword } });
}

export async function deleteAccount(password: string): Promise<void> {
  await request('POST', '/account/delete', { body: { password } });
  close('Sua conta e todos os dados dela foram apagados.');
}
