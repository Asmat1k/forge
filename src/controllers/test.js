import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const runtime = fileURLToPath(new URL('../../node_modules/@sparticuz/chromium/bin/runtime/', import.meta.url));

async function linuxChromiumOptions() {
  const executablePath = join(runtime, 'chromium');
  if (existsSync(executablePath)) {
    return {
      executablePath,
      args: ['--disable-gpu'],
      env: {
        ...process.env,
        FONTCONFIG_PATH: join(runtime, 'fonts'),
        LD_LIBRARY_PATH: [join(runtime, 'lib'), process.env.LD_LIBRARY_PATH].filter(Boolean).join(':'),
      },
    };
  }

  const { default: bundledChromium } = await import('@sparticuz/chromium');
  return {
    executablePath: await bundledChromium.executablePath(),
    args: ['--disable-gpu'],
    env: { ...process.env, FONTCONFIG_PATH: join(tmpdir(), 'fonts') },
  };
}

export async function testPage(req, res) {
  const url = typeof req.query.URL === 'string' ? URL.parse(req.query.URL) : null;
  if (!url || !['http:', 'https:'].includes(url.protocol)) {
    return res.status(400).type('text/plain').send('Expected an HTTP or HTTPS URL');
  }

  if (['kodaktor.ru', 'web-scriptor.ru'].includes(url.hostname)) {
    url.pathname = url.pathname.replace(/^(\/g\/[a-f0-9]+)(?:%27|')$/i, '$1');
  }

  let browser;
  let stage = 'launch Chromium';
  try {
    const options = { timeout: 10000 };
    if (process.platform === 'linux' && process.arch === 'x64') {
      Object.assign(options, await linuxChromiumOptions());
    }
    browser = await chromium.launch(options);
    stage = 'open browser page';
    const page = await browser.newPage();
    page.setDefaultTimeout(10000);
    stage = 'navigate to target';
    await page.goto(url.href, { waitUntil: 'load' });
    stage = 'click #bt';
    await page.locator('#bt').click();
    stage = 'read #inp';
    const result = await page.waitForFunction(() => {
      const value = document.querySelector('#inp')?.value?.trim();
      return value && Number.isFinite(Number(value)) ? value : null;
    }, null, { timeout: 10000 });
    return res.type('text/plain').send(await result.jsonValue());
  } catch (error) {
    const detail = stage === 'launch Chromium' ? error.message : error.name;
    process.stderr.write(`GET /test/ failed to ${stage}: ${detail}\n`);
    if (['launch Chromium', 'open browser page', 'navigate to target'].includes(stage)) {
      try {
        const { clickInline } = await import('./click-inline.js');
        const result = await clickInline(url);
        if (result !== null) return res.type('text/plain').send(result);
      } catch {
        // Preserve the browser failure when the page requires a browser.
      }
    }
    const missingLibrary = /error while loading shared libraries: ([\w.-]+)/.exec(error.message)?.[1];
    const reason = missingLibrary || /net::(ERR_[A-Z_]+)/.exec(error.message)?.[1] || /\b(ENOENT|EACCES|EPERM|ERR_MODULE_NOT_FOUND|SIGKILL|SIGTRAP|EISDIR|ENOSPC)\b/.exec(error.message)?.[1];
    res.set('X-Browser-Failure', reason ? `${stage}: ${reason}` : stage);
    return res.status(502).type('text/plain').send('Unable to read a number from the page');
  } finally {
    await browser?.close();
  }
}
