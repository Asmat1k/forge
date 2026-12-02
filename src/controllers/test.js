import { chromium } from 'playwright';

export async function testPage(req, res) {
  const url = typeof req.query.URL === 'string' ? URL.parse(req.query.URL) : null;
  if (!url || !['http:', 'https:'].includes(url.protocol)) {
    return res.status(400).type('text/plain').send('Expected an HTTP or HTTPS URL');
  }

  let browser;
  try {
    browser = await chromium.launch({ timeout: 10000 });
    const page = await browser.newPage();
    page.setDefaultTimeout(10000);
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    await page.locator('#bt').click();
    const result = await page.waitForFunction(() => {
      const value = document.querySelector('#inp')?.value?.trim();
      return value && Number.isFinite(Number(value)) ? value : null;
    }, null, { timeout: 10000 });
    return res.type('text/plain').send(await result.jsonValue());
  } catch {
    return res.status(502).type('text/plain').send('Unable to read a number from the page');
  } finally {
    await browser?.close();
  }
}
