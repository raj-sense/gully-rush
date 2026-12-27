'use strict';
// No live network, account, save or score writes. Payloads used to exercise
// handler guards fail validation before any Netlify store can be opened.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const pages = 'https://raj-sense.github.io';
const host = 'https://gully-rush-india.netlify.app';
const root = host + '/.netlify/functions/';
const message = 'Online play is resting. Solo racing works.';
const required = {
  room: {}, boards: {'x-gully-run':'100'}, match: {'x-gully-match':'1000'},
  progress: {'x-gully-save':'200'}, metrics: {'x-gully-stats':'200'}
};

async function cors() {
  for (const [name, marker] of Object.entries(required)) {
    const {default: handle} = await import('../netlify/functions/' + name + '.mjs');
    const call = (method, origin, headers = {}) => handle(new Request(root + name, {
      method, headers: {origin, 'sec-fetch-site': origin === host ? 'same-origin' : 'cross-site', ...headers},
      ...(method === 'POST' ? {body:'{}'} : {})
    }));
    const headers = {'content-type':'application/json', ...marker};
    const preflight = {
      'access-control-request-method':'POST',
      'access-control-request-headers':Object.keys(headers).join(', ').toUpperCase()
    };
    const check = (res, status, allow) => {
      assert.equal(res.status, status, name);
      assert.equal(res.headers.get('access-control-allow-origin'), allow ? pages : null);
      assert.equal(res.headers.get('access-control-allow-credentials'), null);
      assert.match(res.headers.get('vary'), /Origin/);
    };
    const options = await call('OPTIONS', pages, preflight);
    check(options, 204, true);
    assert.deepEqual(options.headers.get('access-control-allow-headers').split(', '), Object.keys(headers));
    assert.equal(options.headers.get('access-control-allow-methods'), 'POST');
    check(await call('OPTIONS', pages, {...preflight, 'access-control-request-headers':'Authorization'}), 403, false);
    check(await call('OPTIONS', pages, {...preflight, 'access-control-request-method':'DELETE'}), 403, false);
    for (const origin of ['null', pages + '.example.org', 'https://someone-else.github.io', 'http://raj-sense.github.io']) {
      check(await call('OPTIONS', origin, preflight), 403, false);
      check(await call('POST', origin, headers), 403, false);
    }
    check(await call('POST', pages, headers), 400, true);
    check(await call('POST', host, headers), 400, false);
    if (name !== 'room') check(await call('POST', pages, {'content-type':'application/json'}), 403, true);
    if (name === 'metrics') {
      check(await call('POST', pages, {...headers,dnt:'1'}), 403, true);
      check(await call('POST', pages, {...headers,'sec-gpc':'1'}), 403, true);
    }
    const read = name === 'boards';
    check(await call('OPTIONS', pages, {'access-control-request-method':'GET'}), read ? 204 : 403, read);
    check(await call('GET', pages), read ? 400 : 403, read);
  }
}

async function offline() {
  const events = {}, requests = [];
  const ctx = {
    location: new URL(pages + '/gully-rush/'), navigator: {onLine:false}, document:{hidden:false},
    crypto, TextEncoder, AbortController, DOMException, URLSearchParams, performance,
    setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask, RUSH_API:root,
    localStorage: {getItem:()=>null, setItem(){}},
    addEventListener: (type, fn) => events[type] = fn,
    removeEventListener() {},
    fetch: async (url, opts) => {
      requests.push([url,opts]);
      throw TypeError('No connection');
    }
  };
  ctx.window = ctx;
  ctx.document.addEventListener = ctx.document.removeEventListener = () => {};
  const load = name => vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'src', name+'.js'), 'utf8'), ctx);
  for (const name of ['connect','boards','metrics','cloud']) load(name);
  assert.equal(requests.length, 0, 'Startup must not ping online services');
  const {RushOnline: online, RushBoards: boards, GullyLink: link} = ctx;
  assert.equal(online.message, message);
  assert.equal(await online.available(), false);
  assert.equal(await new Promise(resolve => link.search({failed:resolve, progress(){}})), message);
  assert.equal(await new Promise(resolve => link.host({onClose:resolve})), message);
  const route={id:'cooke', length:4000};
  ctx.Gully={rides:{auto:{name:'Auto'}},cities:[]};
  ctx.RushRoutes={byId: () => route};
  const run={over:'finish', d:4000, official:60, route, ride:'auto'};
  assert.ok(boards.record(run));
  const row = await boards.list(route);
  assert.equal(row.offline, true);
  assert.equal(row.device.cs, 6000);
  assert.equal((await boards.post(run)).ok, false);
  assert.ok(boards.eligible(run));
  assert.equal(requests.length, 0);
  ctx.navigator.onLine=true;
  await Promise.all([online.available(), online.available()]);
  assert.equal((await boards.list(route)).offline, true);
  assert.equal(requests.length, 1, 'Coalesce checks and pause repeated failures');
  assert.equal(requests[0][0], root + 'boards?kind=citycup');
  ctx.fetch = async (url, opts) => {
    assert.equal(opts.credentials, 'omit');
    assert.equal(opts.referrerPolicy, 'no-referrer');
    assert.equal(opts.redirect, 'error');
    requests.push([url, opts]);
    return Response.json(opts.method === 'POST' ? {ok:true} : {rows:[],cities:[]});
  };
  events.online();
  assert.equal((await boards.list(route)).offline, false);
  assert.equal(requests.at(-1)[0], root+'boards?route=cooke&kind=track');
  assert.ok((await boards.post(run)).ok);
  assert.equal(requests.at(-1)[1].headers['x-gully-run'],'100');
  assert.equal(boards.eligible(run), false);
  delete ctx.RUSH_API;
  load('connect');
  await ctx.RushOnline.request('boards');
  assert.equal(requests.at(-1)[0], '/.netlify/functions/boards');
}
(async()=>{
  await cors();
  await offline();
  console.log('Online checks passed. Five API boundaries, private reports, privacy flags, offline solo records, lobby, cooldown and reconnect.');
})().catch(err=>{console.error(err);process.exitCode=1});
