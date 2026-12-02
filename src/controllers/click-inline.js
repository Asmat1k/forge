import { parseHTML } from 'linkedom';
import { getQuickJS, shouldInterruptAfterDeadline } from 'quickjs-emscripten';

export async function clickInline(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!response.ok) return null;

  const { document } = parseHTML(await response.text());
  const button = document.getElementById('bt');
  const input = document.getElementById('inp');
  const handler = button?.getAttribute('onclick');
  if (!input || !handler || button.hasAttribute('disabled')) return null;

  const page = {
    handler,
    value: input.getAttribute('value') ?? '',
    previousSibling: button.previousSibling === input,
    nextSibling: button.nextSibling === input,
    previousElementSibling: button.previousElementSibling === input,
    nextElementSibling: button.nextElementSibling === input,
  };

  const engine = await getQuickJS();
  const result = engine.evalCode(`
    (() => {
      const page = ${JSON.stringify(page)};
      const inp = { value: page.value };
      const bt = {};
      for (const key of ['previousSibling', 'nextSibling', 'previousElementSibling', 'nextElementSibling']) {
        bt[key] = page[key] ? inp : null;
      }

      const document = {
        getElementById: (id) => ({ inp, bt })[id] ?? null,
        querySelector: (selector) => selector.startsWith('#') ? document.getElementById(selector.slice(1)) : null,
      };
      const timers = [];
      const setTimeout = (callback, _delay, ...args) => timers.push(() => callback(...args));
      const click = new Function('document', 'inp', 'bt', 'setTimeout', 'event', page.handler);
      click.call(bt, document, inp, bt, setTimeout, { type: 'click', target: bt, currentTarget: bt });
      while (timers.length) timers.shift()();
      return String(inp.value).trim();
    })()
  `, {
    memoryLimitBytes: 8 * 1024 * 1024,
    shouldInterrupt: shouldInterruptAfterDeadline(Date.now() + 500),
  });

  return result && Number.isFinite(Number(result)) ? result : null;
}
