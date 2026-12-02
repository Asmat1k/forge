import pug from 'pug';
import lex from 'pug-lexer';
import { AUTHOR } from '../constants.js';

const markupTokens = new Set([
  'doctype', 'tag', 'id', 'class', 'text', 'indent', 'outdent', 'newline',
  'start-attributes', 'end-attributes', ':', 'slash', 'eos',
]);
const field = /^(?:random[23]|login)$/;

export async function renderTemplate(req, res) {
  const url = typeof req.query.addr === 'string' ? URL.parse(req.query.addr) : null;
  let data;
  try {
    data = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  } catch {
    return res.sendStatus(400);
  }
  const { random2, random3 } = data ?? {};
  const isValue = (value) => typeof value === 'string' || typeof value === 'number';
  if (!url || !['http:', 'https:'].includes(url.protocol) || !isValue(random2) || !isValue(random3)) {
    return res.sendStatus(400);
  }

  let template;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) return res.sendStatus(502);
    template = await response.text();
  } catch {
    return res.sendStatus(502);
  }

  try {
    // Remote templates may use markup and escaped field references.
    const supported = lex(template).every((token) => {
      if (markupTokens.has(token.type)) return true;
      if (token.type === 'attribute') {
        return token.mustEscape && (token.val === true || field.test(token.val) ||
          /^(?:"[^"\\\r\n]*"|'[^'\\\r\n]*')$/.test(token.val));
      }
      return ['code', 'interpolated-code'].includes(token.type) &&
        token.buffer && token.mustEscape && field.test(token.val.trim());
    });
    if (!supported) return res.sendStatus(422);

    res.set('Content-Security-Policy', 'sandbox');
    return res.type('html').send(pug.render(template, { random2, random3, login: AUTHOR }));
  } catch {
    return res.sendStatus(422);
  }
}
