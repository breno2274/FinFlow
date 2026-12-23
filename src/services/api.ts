// Conversa com o servidor. Todo pedido passa por aqui

import { ApiError } from './errors';

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

interface RequestOptions {
  body?: unknown;
  // Insiste enquanto o servidor acorda. So para pedidos que podem se repetir sem gravar duas vezes
  isRepeatable?: boolean;
  // Pedido feito por conta do site: se nao houver conta aberta, a pessoa nao precisa saber
  isQuiet?: boolean;
}

// O servidor gratuito pode levar cerca de um minuto para acordar
const WAKE_LIMIT = 90_000;
const RETRY_INTERVAL = 3_000;
const UNAVAILABLE = 'O Finflow não respondeu. Confira a sua internet e tente de novo.';

let handleSignedOut: () => void = () => {};

// Registra o que fazer quando o servidor avisa que a sessao terminou
export function onSignedOut(handler: () => void): void {
  handleSignedOut = handler;
}

const wait = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

async function send(method: Method, path: string, body: unknown): Promise<Response> {
  try {
    return await fetch(`/api${path}`, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
      // O cabecalho X-Finflow nao pode ser enviado por outro site: ajuda a barrar pedidos forjados
      headers: { 'X-Finflow': '1', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      credentials: 'same-origin',
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(WAKE_LIMIT)
    });
  } catch {
    throw new ApiError(UNAVAILABLE, 0, 'offline');
  }
}

async function readError(response: Response): Promise<ApiError> {
  try {
    const problem = await response.json();
    if (typeof problem.title === 'string' && typeof problem.code === 'string') {
      return new ApiError(problem.title, response.status, problem.code);
    }
  } catch {
    // Resposta que nao veio do Finflow: vale a mensagem padrao
  }
  return new ApiError(UNAVAILABLE, response.status, 'unavailable');
}

const isTemporary = (error: ApiError): boolean => error.status === 0 || error.status >= 502;

async function attempt<T>(method: Method, path: string, body: unknown): Promise<T> {
  const response = await send(method, path, body);
  if (!response.ok) throw await readError(response);
  return response.status === 204 ? (undefined as T) : response.json();
}

export async function request<T>(method: Method, path: string, options: RequestOptions = {}): Promise<T> {
  const deadline = Date.now() + WAKE_LIMIT;
  for (;;) {
    try {
      return await attempt<T>(method, path, options.body);
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      if (error.code === 'signed_out' && !options.isQuiet) handleSignedOut();
      if (!options.isRepeatable || !isTemporary(error) || Date.now() + RETRY_INTERVAL > deadline) throw error;
      await wait(RETRY_INTERVAL);
    }
  }
}

// Espera o servidor responder antes de um pedido que nao pode ser repetido
export const wakeServer = (): Promise<void> => request('GET', '/status', { isRepeatable: true });
