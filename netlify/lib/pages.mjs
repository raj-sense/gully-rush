// A Pages client can use the guest APIs, never the private metrics report.
// CORS is a browser boundary. The handlers still enforce their own access
// tokens, input limits, request headers and privacy preferences.
const pagesOrigin = 'https://raj-sense.github.io';
const extraHeaders = {
  boards: 'x-gully-run',
  match: 'x-gully-match',
  room: null,
  progress: 'x-gully-save',
  metrics: 'x-gully-stats'
};

export async function withPages(request, endpoint, handle) {
  const {headers, method} = request;
  const pages = headers.get('origin') === pagesOrigin;
  const preflight = method === 'OPTIONS';
  const deny = () => new Response(null, {status: 403, headers: {
    'Cache-Control': 'private, no-store', 'Vary': 'Origin'
  }});
  if (preflight && !pages) return deny();
  if (pages) {
    const verb = preflight ? headers.get('access-control-request-method') : method;
    if (verb !== 'POST' && !(verb === 'GET' && endpoint === 'boards')) return deny();
    if (headers.has('authorization') || headers.has('cookie')) return deny();
    if (preflight) {
      const allowed = verb === 'GET' ? [] : ['content-type', extraHeaders[endpoint]].filter(Boolean);
      const requested = (headers.get('access-control-request-headers') || '').toLowerCase()
        .split(',').map(s => s.trim()).filter(Boolean);
      if (requested.some(name => !allowed.includes(name))) return deny();
      const reply = new Headers({
        'Access-Control-Allow-Origin': pagesOrigin,
        'Access-Control-Allow-Methods': verb,
        'Access-Control-Max-Age': '600',
        'Cache-Control': 'private, no-store',
        'Vary': 'Origin, Access-Control-Request-Method, Access-Control-Request-Headers'
      });
      if (allowed.length) reply.set('Access-Control-Allow-Headers', allowed.join(', '));
      return new Response(null, {status: 204, headers: reply});
    }
  }
  const response = await handle(request, pages);
  response.headers.append('Vary', 'Origin');
  if (pages) response.headers.set('Access-Control-Allow-Origin', pagesOrigin);
  return response;
}
