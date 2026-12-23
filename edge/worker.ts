// Borda do Finflow no Cloudflare. Os arquivos do site saem direto do Cloudflare, sem passar por aqui;
// este codigo cuida de /api, que confere e repassa para o servidor em C#, e mantem o servidor acordado.

interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface Env {
  // Endereco do servidor e segredo que prova que o pedido passou por aqui. Ficam nos segredos do Cloudflare
  API_ORIGIN: string;
  EDGE_SECRET: string;
  REQUESTS: RateLimiter;
  SIGN_INS: RateLimiter;
}

const COOKIE = '__Host-finflow';
const METHODS = ['GET', 'POST', 'PUT', 'DELETE'];
const PATH = /^\/api(\/[a-z0-9-]+){1,3}$/;
const IMPORT_PATH = '/api/data/import';
const SIGN_IN_PATHS = ['/api/account/login', '/api/account/register', '/api/account/password', '/api/account/delete'];

const MAX_BODY = 16 * 1024;
const MAX_IMPORT = 4 * 1024 * 1024;
// O servidor gratuito pode levar cerca de um minuto para acordar
const TIMEOUT = 80_000;

const SECURITY_HEADERS = {
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Referrer-Policy': 'no-referrer',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff'
};

// Mesmo formato dos erros do servidor, que o site ja sabe mostrar
function refuse(status: number, code: string, title: string, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify({ status, title, code }), {
    status,
    headers: { ...SECURITY_HEADERS, 'Content-Type': 'application/problem+json', ...headers }
  });
}

const notFound = () => refuse(404, 'not_found', 'Não encontrado.');
const refused = () => refuse(403, 'refused', 'Pedido recusado.');
const unavailable = () => refuse(503, 'unavailable', 'O servidor está acordando. Tente de novo em instantes.', { 'Retry-After': '5' });

// Em IPv6 uma pessoa controla o bloco /64 inteiro, entao o bloco conta como um visitante so
export function visitorKey(ip: string): string {
  if (!ip.includes(':')) return ip;
  const [start, end = ''] = ip.toLowerCase().split('::');
  const head = start ? start.split(':') : [];
  const tail = end ? end.split(':') : [];
  const gap = ip.includes('::') ? Array(Math.max(0, 8 - head.length - tail.length)).fill('0') : [];
  return [...head, ...gap, ...tail].slice(0, 4).map(part => part.replace(/^0+(?=.)/, '')).join(':');
}

// So o cookie do Finflow segue adiante
function sessionCookie(request: Request): string | null {
  const cookies = (request.headers.get('Cookie') ?? '').split(';').map(part => part.trim());
  return cookies.find(part => part.startsWith(`${COOKIE}=`)) ?? null;
}

// Um pedido que altera dados precisa ter saido do proprio site
function cameFromSite(request: Request, url: URL): boolean {
  return request.method === 'GET'
    || (request.headers.get('Origin') === url.origin && request.headers.get('X-Finflow') === '1');
}

// Lista fechada: nada do que o visitante mandou passa sem estar aqui
function headersForServer(request: Request, env: Env, url: URL, ip: string): Headers {
  const headers = new Headers({ 'X-Edge-Secret': env.EDGE_SECRET, 'X-Client-IP': ip });
  const cookie = sessionCookie(request);
  if (cookie) headers.set('Cookie', cookie);
  if (request.method !== 'GET') {
    headers.set('Origin', url.origin);
    headers.set('X-Finflow', '1');
  }
  if (request.body) headers.set('Content-Type', 'application/json');
  return headers;
}

async function forward(request: Request, env: Env, url: URL, ip: string): Promise<Response> {
  let answer: Response;
  try {
    answer = await fetch(new URL(url.pathname, env.API_ORIGIN), {
      method: request.method,
      headers: headersForServer(request, env, url, ip),
      // Ler o corpo antes garante que o tamanho conferido e o tamanho enviado
      body: request.body ? await request.arrayBuffer() : undefined,
      redirect: 'manual',
      signal: AbortSignal.timeout(TIMEOUT)
    });
  } catch {
    return unavailable();
  }

  // Enquanto o servidor acorda, quem responde e a hospedagem, com uma pagina que nao e do Finflow
  const type = answer.headers.get('Content-Type') ?? '';
  const isOurs = answer.status === 204 || /^application\/(problem\+)?json\b/.test(type);
  if (!isOurs) return unavailable();

  const headers = new Headers(SECURITY_HEADERS);
  if (type) headers.set('Content-Type', type);
  const retryAfter = answer.headers.get('Retry-After');
  if (retryAfter) headers.set('Retry-After', retryAfter);
  for (const cookie of answer.headers.getSetCookie()) {
    if (cookie.startsWith(`${COOKIE}=`)) headers.append('Set-Cookie', cookie);
  }
  return new Response(answer.body, { status: answer.status, headers });
}

async function handle(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (!PATH.test(url.pathname)) return notFound();
  if (!METHODS.includes(request.method)) return refuse(405, 'refused', 'Pedido recusado.', { Allow: METHODS.join(', ') });
  if (!cameFromSite(request, url)) return refused();

  // Sem tamanho declarado nao da para recusar um envio enorme antes de recebe-lo
  const length = request.headers.get('Content-Length');
  if (request.body && length === null) return refuse(411, 'request_invalid', 'Pedido inválido.');
  if (Number(length ?? 0) > (url.pathname === IMPORT_PATH ? MAX_IMPORT : MAX_BODY)) {
    return refuse(413, 'too_large', 'O envio é grande demais.');
  }

  const ip = request.headers.get('CF-Connecting-IP') ?? '';
  const limiters = SIGN_IN_PATHS.includes(url.pathname) ? [env.REQUESTS, env.SIGN_INS] : [env.REQUESTS];
  for (const limiter of limiters) {
    const { success } = await limiter.limit({ key: visitorKey(ip) });
    if (!success) {
      return refuse(429, 'too_many_attempts', 'Muitas tentativas. Espere um minuto e tente de novo.', { 'Retry-After': '60' });
    }
  }

  return forward(request, env, url, ip);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      return await handle(request, env);
    } catch (error) {
      // So o tipo do erro: a mensagem poderia trazer algo do pedido
      console.error('Falha na borda', error instanceof Error ? error.name : 'desconhecida');
      return refuse(500, 'unexpected', 'Algo deu errado. Tente de novo em instantes.');
    }
  },

  // A hospedagem gratuita dorme depois de 15 minutos parada. Esta visita a cada 10 impede isso
  async scheduled(_event: unknown, env: Env): Promise<void> {
    const answer = await fetch(new URL('/health', env.API_ORIGIN), { signal: AbortSignal.timeout(TIMEOUT) });
    if (!answer.ok) throw new Error(`O servidor respondeu ${answer.status}`);
  }
};
