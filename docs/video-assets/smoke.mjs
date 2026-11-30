import puppeteer from 'puppeteer-core';
import fs from 'fs';
const BASE = process.env.BASE || 'http://localhost:3311';
const OUT = process.env.OUT || '/workspace/ghostwriter/docs/video-assets';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const results = []; const errors = [];
const ok = (name, cond, extra='') => { results.push(`${cond ? 'PASS' : 'FAIL'} ${name} ${extra}`); };
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--window-size=1280,800'] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
const rec = process.env.REC ? await page.screencast({ path: `${OUT}/flow-parse-proof.webm` }) : null;
await page.goto(BASE, { waitUntil: 'networkidle0' });
await sleep(800);
await page.evaluate(() => window.scrollTo(0, 0));
await page.screenshot({ path: `${OUT}/01-hero-graveyard.png` });
const badge = await page.$eval('.badge', e => e.textContent.trim());
ok('demo badge', /demo/i.test(badge), badge);
const names = await page.$$eval('.gallery-card-name', els => els.map(e => e.textContent.trim()));
ok('8 gallery cards', names.length === 8, JSON.stringify(names));
ok('Parse first', /parse/i.test(names[0] || ''));
ok('retired gone', !names.some(n => /clippy|myspace|google reader/i.test(n)));
const stacks = await page.$$eval('#stack option', o => o.map(x => x.value));
ok('stack options', true, stacks.join(','));
async function resurrect(i, stack) {
  const cards = await page.$$('.gallery-card'); await cards[i].click(); await sleep(300);
  if (stack) await page.select('#stack', stack);
  await page.click('button.primary');
  await page.waitForSelector('.tomb', { timeout: 20000 }); await sleep(600);
}
async function tab(label) {
  const tabs = await page.$$('[role="tab"]');
  for (const t of tabs) { const s = await t.evaluate(e => e.textContent); if (s.includes(label)) { await t.click(); await sleep(400); return true; } }
  return false;
}
for (let i = 0; i < names.length; i++) {
  await resurrect(i);
  const cls = await page.$eval('.tomb', e => e.className);
  ok(`resurrect ${names[i]}`, /era-/.test(cls), cls);
  const slug = names[i].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const tomb = await page.$('.tomb'); await tomb.screenshot({ path: `${OUT}/tomb-${String(i+1).padStart(2,'0')}-${slug}.png` });
  if (await tab('Contract')) {
    const btn = await page.$('.proof button');
    if (btn) {
      await btn.click();
      await page.waitForSelector('.proof-verdict', { timeout: 30000 }).catch(() => {});
      await sleep(500);
      const items = await page.$$eval('.proof-results li', l => l.map(x => x.textContent.trim()));
      ok(`proof ${names[i]}`, items.length > 0 && items.every(t => /✓/.test(t)), `${items.length} props`);
    } else ok(`contract-only ${names[i]}`, true);
    await page.evaluate(() => (document.querySelector('.proof-verdict') || document.querySelector('.proof'))?.scrollIntoView({ block: 'center' })); await sleep(300);
    await page.screenshot({ path: `${OUT}/contract-${String(i+1).padStart(2,'0')}-${slug}.png` });
  }
  if (i === 0) {
    await tab('Before'); await page.screenshot({ path: `${OUT}/02-parse-before-after.png` });
    await tab('design'); await page.screenshot({ path: `${OUT}/03-parse-design.png` });
  }
}
if (stacks.includes('aws-sam')) {
  await resurrect(0, 'aws-sam'); await tab('Starter');
  const files = await page.$$eval('.tree button', b => b.map(x => x.textContent.trim()));
  ok('aws-sam files', files.includes('template.yaml') && files.some(f => /properties/.test(f)), files.join(','));
  const btns = await page.$$('.tree button');
  for (const b of btns) { if ((await b.evaluate(e => e.textContent.trim())) === 'template.yaml') { await b.click(); await sleep(300); } }
  await page.screenshot({ path: `${OUT}/04-parse-aws-sam-template.png` });
  await tab('Before'); await page.screenshot({ path: `${OUT}/05-parse-aws-afterlife.png` });
}
// abandoned idea -> generic era
const sample = await page.$('.row button'); if (sample) { await page.click('.seg button'); await sample.click(); await page.click('button.primary'); await page.waitForSelector('.tomb'); await sleep(400); const c = await page.$eval('.tomb', e => e.className); ok('idea -> generic', /generic/.test(c), c); }
if (rec) await rec.stop();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await page.goto(BASE, { waitUntil: 'networkidle0' }); await sleep(500);
const wraps = await page.$eval('.badge', e => e.getClientRects().length);
ok('badge no wrap at 390', wraps === 1);
await page.screenshot({ path: `${OUT}/06-mobile-390.png` });
ok('no console errors', errors.length === 0, errors.slice(0,3).join(' | '));
await browser.close();
fs.writeFileSync(`${OUT}/smoke-results.txt`, results.join('\n') + '\n');
console.log(results.join('\n'));
