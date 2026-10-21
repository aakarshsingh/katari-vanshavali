// Transliteration wiring test: loads the real api.js + transliterate.js as
// classic scripts in one shared global (like the browser), then types into a
// name field and checks that the public sidebar path actually calls the API.
// Regression guard: a top-level `const api` is NOT a `window` property, so a
// `window.api` lookup silently fell back to "Suggestions unavailable".

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const JS = path.join(__dirname, '..', 'public', 'js');

function mkInput(value, container) {
  const handlers = {};
  return {
    value,
    nextElementSibling: container,
    addEventListener(type, fn) { handlers[type] = fn; },
    dispatchEvent() {},
    fire(type) { handlers[type](); },
  };
}

function loadScripts(fetchCalls) {
  const ctx = {
    fetch: async (url, opts) => {
      fetchCalls.push({ url, body: JSON.parse(opts.body) });
      return { ok: true, json: async () => ({ options: ['राम', 'रम'] }) };
    },
    setTimeout: (fn) => { fn(); return 0; }, // skip the 600ms debounce
    clearTimeout() {},
    Event: function Event(type) { this.type = type; },
    document: { createElement: () => ({ addEventListener() {} }) },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const file of ['api.js', 'transliterate.js']) {
    vm.runInContext(fs.readFileSync(path.join(JS, file), 'utf8'), ctx, { filename: file });
  }
  return ctx;
}

describe('attachTransliterate (public sidebar wiring)', () => {
  test('typing an English name calls /api/transliterate via the global api', async () => {
    const fetchCalls = [];
    const ctx = loadScripts(fetchCalls);
    const chips = { innerHTML: '', appendChild() {} };
    const nameEn = mkInput('Ram', chips);
    const nameHi = mkInput('', null);

    ctx.attachTransliterate(nameEn, nameHi);
    nameEn.fire('keyup');
    await new Promise((r) => setImmediate(r));

    expect(chips.innerHTML).not.toMatch(/unavailable/);
    expect(fetchCalls).toEqual([{ url: '/api/transliterate', body: { text: 'Ram' } }]);
    expect(nameHi.value).toBe('राम'); // blank Hindi field auto-fills with the first option
  });
});
