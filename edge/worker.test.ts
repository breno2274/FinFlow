import { beforeEach, describe, expect, it, vi } from 'vitest';
import worker, { Env, visitorKey } from './worker';

const SITE = 'https://finflow.exemplo.workers.dev';
const SESSION = '__Host-finflow=token';

let sent: { url: string; init: RequestInit & { headers: Headers } } | null;
let reply: () => Response | Promise<Response>;
let blocked: string[];

const limiter = (name: string) => ({
  limit: async ({ key }: { key: string }) => ({ success: !blocked.includes(`${name}:${key}`) })
});
const env: Env = {
  API_ORIGIN: 'https://servidor.exemplo',
  EDGE_SECRET: 'segredo-da-borda',
  REQUESTS: limiter('geral'),
  SIGN_INS: limiter('entrada')
};

const call = (path: string, init: RequestInit = {}, headers: Record<string, string> = {}) =>
  worker.fetch(new Request(`${SITE}${path}`, { ...init, headers: { 'CF-Connecting-IP': '203.0.113.7', ...headers } }), env);

const fromSite = (body?: string): Record<string, string> => ({
  Origin: SITE,
  'X-Finflow': '1',
  ...(body === undefined ? {} : { 'Content-Length': String(body.length), 'Content-Type': 'application/json' })
});

const post = (path: string, body: string, headers: Record<string, string> = {}) =>
  call(path, { method: 'POST', body }, { ...fromSite(body), ...headers });

beforeEach(() => {
  sent = null;
  blocked = [];
  reply = () => Response.json({ ok: true });
  vi.stubGlobal('fetch', async (url: URL, init: RequestInit) => {
    sent = { url: String(url), init: { ...init, headers: new Headers(init.headers) } };
    return reply();
  });
});

describe('o que chega ao servidor', () => {
  it('leva o segredo, o endereco visto pelo Cloudflare e so o cookie do Finflow', async () => {
    await call('/api/data', {}, { Cookie: `outro=1; ${SESSION}; mais=2` });

    expect(sent!.url).toBe('https://servidor.exemplo/api/data');
    expect(Object.fromEntries(sent!.init.headers)).toEqual({
      'x-edge-secret': 'segredo-da-borda',
      'x-client-ip': '203.0.113.7',
      cookie: SESSION
    });
  });

  it('descarta cabecalhos forjados pelo visitante', async () => {
    await call('/api/data', {}, {
      'X-Client-IP': '1.1.1.1', 'X-Edge-Secret': 'chute', 'X-Forwarded-For': '1.1.1.1', 'X-Forwarded-Host': 'mau.exemplo', Authorization: 'x'
    });

    expect(sent!.init.headers.get('X-Client-IP')).toBe('203.0.113.7');
    expect(sent!.init.headers.get('X-Edge-Secret')).toBe('segredo-da-borda');
    expect([...sent!.init.headers.keys()]).toEqual(['x-client-ip', 'x-edge-secret']);
  });

  it('nao repassa parametros do endereco', async () => {
    await call('/api/data?token=abc');
    expect(sent!.url).toBe('https://servidor.exemplo/api/data');
  });

  it.each(['/api', '/api/', '/api/../health', '/api/%2e%2e/health', '/api/data/a/b/c', '/api/Data', '/api/a%2Fb', '/api//data', '/health'])(
    'nao repassa o caminho %s', async path => {
      expect((await call(path)).status).toBe(404);
      expect(sent).toBeNull();
    }
  );
});

describe('pedidos forjados por outro site', () => {
  it.each([
    ['de outra origem', { Origin: 'https://mau.exemplo' }],
    ['de origem parecida', { Origin: `${SITE}.mau.exemplo` }],
    ['de origem nula', { Origin: 'null' }],
    ['sem o cabecalho proprio', { 'X-Finflow': '' }]
  ])('recusa %s', async (_name, headers) => {
    expect((await post('/api/transactions', '{}', headers)).status).toBe(403);
    expect(sent).toBeNull();
  });

  it('recusa sem origem', async () => {
    expect((await call('/api/data/clear', { method: 'POST' }, { 'X-Finflow': '1' })).status).toBe(403);
  });

  it('aceita do proprio site', async () => {
    expect((await post('/api/transactions', '{}')).status).toBe(200);
    expect(sent!.init.headers.get('Origin')).toBe(SITE);
  });

  it.each(['PATCH', 'OPTIONS', 'HEAD'])('recusa o metodo %s', async method => {
    expect((await call('/api/data', { method }, fromSite())).status).toBe(405);
  });
});

describe('abuso', () => {
  it('recusa envios grandes antes de repassar', async () => {
    expect((await post('/api/transactions', 'x'.repeat(16 * 1024 + 1))).status).toBe(413);
    expect((await post('/api/transactions', 'x', { 'Content-Length': String(16 * 1024 + 1) })).status).toBe(413);
  });

  it('recusa envio sem tamanho declarado', async () => {
    const answer = await call('/api/transactions', { method: 'POST', body: '{}' }, { Origin: SITE, 'X-Finflow': '1' });
    expect(answer.status).toBe(411);
  });

  it('limita visitantes insistentes, com limite proprio para quem tenta senhas ou codigos', async () => {
    blocked = ['entrada:203.0.113.7'];
    const answer = await post('/api/account/login', '{}');
    expect(answer.status).toBe(429);
    expect(answer.headers.get('Retry-After')).toBe('60');
    expect((await post('/api/account/recover', '{}')).status).toBe(429);
    expect((await post('/api/account/recovery-code', '{}')).status).toBe(429);
    expect((await call('/api/data')).status).toBe(200);

    blocked = ['geral:203.0.113.7'];
    expect((await call('/api/data')).status).toBe(429);
  });

  it.each([
    ['203.0.113.7', '203.0.113.7'],
    ['2001:0db8:0001:0002:aaaa:bbbb:cccc:dddd', '2001:db8:1:2'],
    ['2001:db8:1:2::1', '2001:db8:1:2'],
    ['2001:db8::1', '2001:db8:0:0'],
    ['::1', '0:0:0:0']
  ])('agrupa %s em %s', (ip, key) => {
    expect(visitorKey(ip)).toBe(key);
  });
});

describe('o que volta para o visitante', () => {
  it('leva so cabecalhos conhecidos e nunca guarda em cache', async () => {
    reply = () => {
      const headers = new Headers({ 'Content-Type': 'application/json', Server: 'Kestrel', 'X-Render-Origin': 'x', 'Cache-Control': 'public' });
      headers.append('Set-Cookie', `${SESSION}; Path=/; Secure; HttpOnly`);
      headers.append('Set-Cookie', 'intruso=1');
      return new Response('{}', { headers });
    };
    const answer = await call('/api/data');

    expect(answer.headers.get('Cache-Control')).toBe('no-store');
    expect(answer.headers.getSetCookie()).toEqual([`${SESSION}; Path=/; Secure; HttpOnly`]);
    expect(answer.headers.has('Server')).toBe(false);
    expect(answer.headers.has('X-Render-Origin')).toBe(false);
    expect(answer.headers.get('Content-Security-Policy')).toContain("default-src 'none'");
  });

  it('repassa o erro do servidor com o prazo de espera', async () => {
    reply = () => new Response('{"code":"too_many_attempts"}', {
      status: 429, headers: { 'Content-Type': 'application/problem+json', 'Retry-After': '30' }
    });
    const answer = await call('/api/data');
    expect(answer.status).toBe(429);
    expect(answer.headers.get('Retry-After')).toBe('30');
  });

  it.each([
    ['pagina da hospedagem', () => new Response('<h1>Service waking up</h1>', { headers: { 'Content-Type': 'text/html' } })],
    ['redirecionamento', () => new Response(null, { status: 302, headers: { Location: 'https://mau.exemplo' } })],
    ['falha de rede', () => Promise.reject(new Error('sem rota para servidor.exemplo'))]
  ])('troca %s por um aviso do Finflow', async (_name, answerWith) => {
    reply = answerWith as () => Response;
    const answer = await call('/api/data');
    expect(answer.status).toBe(503);
    expect(await answer.json()).toMatchObject({ code: 'unavailable' });
    expect(answer.headers.has('Location')).toBe(false);
  });

  it('aceita resposta vazia de sucesso', async () => {
    reply = () => new Response(null, { status: 204 });
    expect((await call('/api/transactions/x', { method: 'DELETE' }, fromSite())).status).toBe(204);
  });
});

describe('visita de hora marcada', () => {
  it('chama a rota de saude sem mandar o segredo', async () => {
    reply = () => new Response('ok');
    await worker.scheduled(null, env);
    expect(sent!.url).toBe('https://servidor.exemplo/health');
    expect([...sent!.init.headers.keys()]).toEqual([]);
  });

  it('aparece como falha quando o servidor nao esta bem', async () => {
    reply = () => new Response(null, { status: 502 });
    await expect(worker.scheduled(null, env)).rejects.toThrow('502');
  });
});
