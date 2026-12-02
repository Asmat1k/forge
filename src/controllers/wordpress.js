import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { request as requestHttps } from 'node:https';

let wordpress;

async function startWordPress(siteUrl) {
  const { runCLI } = await import('@wp-playground/cli');
  const blueprint = JSON.parse(await readFile(new URL('../../wordpress/blueprint.json', import.meta.url), 'utf8'));
  blueprint.steps.push({
    step: 'runPHP',
    code: `<?php require '/wordpress/wp-load.php'; wp_set_password('${randomBytes(32).toString('hex')}', 1);`,
  });
  const { serverUrl } = await runCLI({
    command: 'server',
    port: 0,
    'site-url': siteUrl,
    php: '8.3',
    wp: '6.9',
    intl: false,
    workers: 1,
    login: false,
    blueprint,
  });
  return serverUrl;
}

export async function proxyWordPress(req, res, http) {
  try {
    let upstream = process.env.WORDPRESS_UPSTREAM;
    const headers = { ...req.headers };

    if (!upstream) {
      if (!['GET', 'HEAD'].includes(req.method)) return res.sendStatus(405);
      const host = req.get('host');
      const origin = host === 'forge-dobrov.onreza.app'
        ? 'https://forge-dobrov.onreza.app'
        : `http://localhost:${process.env.PORT || 3000}`;
      const siteUrl = new URL(process.env.WORDPRESS_PUBLIC_URL || '/wordpress/', origin);
      wordpress ??= startWordPress(siteUrl.href).catch((error) => {
        wordpress = undefined;
        throw error;
      });
      upstream = await wordpress;
      headers.host = siteUrl.host;
      delete headers.cookie;
      delete headers.authorization;
    }

    const upstreamUrl = new URL(upstream);
    const requestUpstream = upstreamUrl.protocol === 'https:' ? requestHttps : http.request;
    const request = requestUpstream(upstreamUrl, {
      method: req.method,
      path: req.originalUrl,
      headers,
      timeout: 10000,
    }, (response) => {
      res.writeHead(response.statusCode, response.headers);
      response.on('error', () => res.destroy());
      response.pipe(res);
    });
    request.on('timeout', () => request.destroy());
    request.on('error', () => {
      if (res.headersSent) return res.destroy();
      res.sendStatus(502);
    });
    res.on('close', () => request.destroy());
    req.pipe(request);
  } catch (error) {
    console.error('WordPress upstream failed:', error.message);
    res.sendStatus(502);
  }
}
