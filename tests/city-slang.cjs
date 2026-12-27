'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const code = file => fs.readFileSync(path.join(__dirname, '..', 'src', file + '.js'), 'utf8');

global.window = global;
for (const file of ['physics', 'three-r180', 'traces', 'routes']) vm.runInThisContext(code(file));
const languages = {Bengaluru: 'kn', Kolkata: 'bn', Delhi: 'hi', Mumbai: 'mr'};
const scripts = {kn: /[ಀ-೿]/, bn: /[ঀ-৿]/, hi: /[ऀ-ॿ]/, mr: /[ऀ-ॿ]/};
const slots = ['nitro', 'jump', 'pass', 'police', 'win', 'horn'];

// The fallback still has to caption the right line when no native voice exists.
function booth(prefs) {
  let now = 0;
  const calls = [];
  const ctx = {
    performance: {now: () => now},
    document: {hidden: false},
    localStorage: {getItem() {
      if (prefs === 'blocked') throw Error('Storage blocked');
      return JSON.stringify(prefs);
    }},
    RushVoice: {stop() {}, has: s => s === 'horn', fire: s => calls.push(['clip', s])},
    RushAnnouncer: {slots, has: s => slots.includes(s), play: s => calls.push(['host', s]), caption: s => s, stop() {}},
    rushAudio: {stopSpeech() {}, sayLocal(text, language) {
      assert.match(text, scripts[language]);
      calls.push([language, text]);
      return false;
    }}
  };
  ctx.window = ctx;
  vm.runInNewContext(code('booth'), ctx, {filename: 'booth.js'});
  return {voice: ctx.RushBooth, calls, doc: ctx.document, wait(ms) {now += ms}};
}

const {voice, calls, doc, wait} = booth('blocked');
assert.equal(voice.autoCity(), true);
const openings = new Set();
for (const route of RushRoutes.list) {
  voice.stop();
  const first = voice.intro(route);
  assert.ok(first && first.length <= 34, route.name);
  assert.equal(calls.at(-1)[0], languages[route.city]);
  assert.equal(voice.intro(route), '');
  assert.equal(voice.say('nitro', route.city), '');
  voice.stop();
  assert.notEqual(voice.intro(route), first, route.name);
  openings.add(first);
}
assert.equal(openings.size, 30);
for (const [id, landmark] of [['cup-sea', /Worli/], ['cup-delhi', /Munirka/]]) {
  voice.stop();
  assert.match(voice.intro(RushRoutes.byId(id)), landmark);
}

const captions = new Set();
for (const [city, lang] of Object.entries(languages)) {
  for (const slot of slots) {
    const cycle = [];
    for (let i=0; i<4; i++) {
      wait(8100);
      const line = voice.say(slot, city);
      assert.ok(line && line.length <= 34, line);
      assert.equal(calls.at(-1)[0], lang);
      cycle.push(line);
      captions.add(line);
      wait(8099);
      assert.equal(voice.say('jump', city), '');
    }
    assert.equal(new Set(cycle).size, 3);
    assert.equal(cycle[0], cycle[3]);
  }
}
assert.equal(captions.size, 72);
voice.stop();
doc.hidden = true;
assert.equal(voice.say('horn', 'Delhi', true), '');
assert.equal(voice.intro(RushRoutes.list[0]), '');
doc.hidden = false;
assert.ok(voice.say('horn', 'Delhi', true));
assert.equal(voice.intro(RushRoutes.list[0]), '');
assert.equal(voice.say('horn', 'Delhi', true), '');
wait(900);
assert.ok(voice.say('horn', 'Delhi', true));

const pinned = booth({source:'city', automatic:true, pack:'Kolkata'});
assert.ok(pinned.voice.intro(RushRoutes.list.find(r => r.city === 'Mumbai')));
assert.equal(pinned.calls[0][0], 'bn');
for (const source of ['off','personal','host','city']) {
  const saved = booth({source, automatic: source !== 'city'});
  assert.equal(saved.voice.autoCity(), false);
  assert.equal(saved.voice.intro(RushRoutes.list[0]), '');
  const line = saved.voice.say('horn', 'Delhi');
  if (source === 'personal') assert.deepEqual(saved.calls, [['clip','horn']]);
  else if (source === 'host') assert.deepEqual(saved.calls, [['host','horn']]);
  else assert.equal(line, '');
}
console.log('City slang passed: 30 routes, 72 event lines, 4 scripts/language packs, replay rotation, cooldown, manual cues, saved sources and blocked storage.');
