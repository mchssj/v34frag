import { afterEach, expect, it, vi } from 'vitest';
import { json, testEnv } from '../helpers';
import { createApp } from '../../src/app';

afterEach(() => vi.unstubAllGlobals());

// El menú pide esto cada minuto en cada pestaña: antes sumaba 4 conteos por tipo que nadie usaba (2027-01-01-menos-consultas).
it('GET /matches hace una sola consulta, con el total', async () => {
  const urls: string[] = [];
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
    urls.push(String(input instanceof Request ? input.url : input));
    return Response.json([], { headers: { 'content-range': '*/7' } });
  }));
  const res = await createApp().request('/api/v1/matches?status=live&kind=mix&per=1&game=v34', {}, testEnv());
  expect(res.status).toBe(200);
  expect(await json(res)).toMatchObject({ items: [], total: 7, page: 1, per: 1 });
  expect(urls).toHaveLength(1);
  expect(urls[0]).toContain('/rest/v1/match_list?');
  expect(urls[0]).toContain('kind=eq.mix');
});
