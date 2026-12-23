// Quem esta usando o site: ninguem, um visitante na demonstracao ou uma pessoa com conta

import { useSyncExternalStore } from 'react';
import { Theme } from '../types';
import { applyTheme } from '../utils/theme';
import { onSignedOut, request, wakeServer } from './api';
import { describeError } from './errors';
import { forgetDemo, keepDemoSaved, loadDemo, localRepository, readOwnDemoData, resetDemo } from './localRepository';
import { ApiData, readData, remoteRepository } from './remoteRepository';
import { closeData, getProfile, openData, replaceAllData } from './storage';

export type SessionMode = 'demo' | 'account';

export interface Session {
  status: 'closed' | 'opening' | 'open' | 'failed';
  mode: SessionMode | null;
  // Recado para a proxima tela, como o motivo de a pessoa ter voltado para a entrada
  notice: string | null;
}

// So o modo fica guardado no navegador. Os dados e a identidade da conta, nunca
const MODE_KEY = 'finflow_mode';

let session: Session = { status: 'closed', mode: null, notice: null };
let stopSavingDemo: () => void = () => {};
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

export function getSavedMode(): SessionMode | null {
  try {
    const mode = localStorage.getItem(MODE_KEY);
    return mode === 'demo' || mode === 'account' ? mode : null;
  } catch {
    return null;
  }
}

function saveMode(mode: SessionMode | null): void {
  try {
    if (mode) localStorage.setItem(MODE_KEY, mode);
    else localStorage.removeItem(MODE_KEY);
  } catch {
    // Sem armazenamento, a escolha vale so para esta visita
  }
}

function openAccount(data: ApiData): void {
  stopSavingDemo();
  openData(readData(data), remoteRepository);
  applyTheme(data.profile.theme);
  saveMode('account');
  setSession({ status: 'open', mode: 'account', notice: null });
}

function close(notice: string | null = null): void {
  stopSavingDemo();
  closeData();
  saveMode(null);
  setSession({ status: 'closed', mode: null, notice });
}

onSignedOut(() => {
  if (session.mode === 'account') close('Sua sessão terminou. Entre de novo para continuar.');
});

export function openDemo(): void {
  stopSavingDemo();
  openData(loadDemo(), localRepository);
  stopSavingDemo = keepDemoSaved();
  applyTheme(getProfile().theme);
  saveMode('demo');
  setSession({ status: 'open', mode: 'demo', notice: null });
}

export function restoreDemo(): void {
  stopSavingDemo();
  resetDemo();
  openDemo();
}

// Reabre a conta de quem ja tinha entrado; os demais caem direto na demonstracao
export async function resumeSession(): Promise<void> {
  if (session.status === 'open' || session.status === 'opening') return;
  if (getSavedMode() !== 'account') {
    openDemo();
    return;
  }

  setSession({ status: 'opening', mode: 'account', notice: null });
  try {
    openAccount(await request<ApiData>('GET', '/data', { isRepeatable: true }));
  } catch (error) {
    // Se a sessao terminou, o aviso acima ja fechou tudo
    if (getSession().status === 'opening') setSession({ status: 'failed', mode: 'account', notice: describeError(error) });
  }
}

export async function signIn(email: string, password: string): Promise<void> {
  openAccount(await request<ApiData>('POST', '/account/login', { body: { email, password }, isRepeatable: true }));
}

export interface SignUpValues {
  name: string;
  email: string;
  password: string;
  theme: Theme;
  // Leva para a conta o que foi lancado na demonstracao
  bringDemo: boolean;
}

export async function signUp({ bringDemo, ...values }: SignUpValues): Promise<void> {
  const demo = bringDemo ? readOwnDemoData() : null;
  await wakeServer();
  openAccount(await request<ApiData>('POST', '/account/register', { body: values }));
  if (!demo) return;
  try {
    await replaceAllData(demo);
    forgetDemo();
  } catch (error) {
    setSession({
      ...session,
      notice: `Sua conta foi criada, mas os lançamentos da demonstração não vieram junto. ${describeError(error)}`
    });
  }
}

export function dismissNotice(): void {
  setSession({ ...session, notice: null });
}

export async function signOut(everywhere = false): Promise<void> {
  if (session.mode === 'account') await request('POST', everywhere ? '/account/logout-all' : '/account/logout');
  close();
}

export function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  return request('POST', '/account/password', { body: { currentPassword, newPassword } });
}

export async function deleteAccount(password: string): Promise<void> {
  await request('POST', '/account/delete', { body: { password } });
  close('Sua conta e todos os dados dela foram apagados.');
}
