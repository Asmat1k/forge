export async function testPage(req, res) {
  const url = typeof req.query.URL === 'string' ? URL.parse(req.query.URL) : null;
  if (!url || !['http:', 'https:'].includes(url.protocol)) {
    return res.status(400).type('text/plain').send('Expected an HTTP or HTTPS URL');
  }

  let browser;
  let stage = 'launch Chromium';
  try {
    process.env.PLAYWRIGHT_BROWSERS_PATH ??= '0';
    const { chromium } = await import('playwright');
    browser = await chromium.launch({ timeout: 10000 });
    stage = 'open browser page';
    const page = await browser.newPage();
    page.setDefaultTimeout(10000);
    stage = 'navigate to target';
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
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
    return res.status(502).type('text/plain').send('Unable to read a number from the page');
  } finally {
    await browser?.close();
  }
}
