/**
 * Opens the built site in a real browser and checks what only a browser can show: layout at phone and desktop
 * sizes in both themes, accessibility rules (axe), search, the note filter, maths, code, diagrams, the figure
 * viewer, the language redirect and the page for unknown addresses.
 *
 * The site is served from `dist` by a plain file server under a sub-folder, exactly as on GitHub Pages:
 *
 *   $env:BASE_PATH='/personal-website/'; npm run build; npm run test:browser
 *
 * Screenshots are written to `test-results/`. The browser is the Chrome or Edge that is installed on the computer.
 */
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { AxeBuilder } from '@axe-core/playwright';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { serve } from '../scripts/serve.ts';

const base = process.env.BASE_PATH ?? '/', shots = path.resolve('test-results');
rmSync(shots, { recursive: true, force: true });
mkdirSync(shots, { recursive: true });
const { server, origin, url: home } = await serve(path.resolve('dist'), base);

async function launch(): Promise<Browser> {
  for (const channel of ['chrome', 'msedge']) { try { return await chromium.launch({ channel }); } catch { /* try the next one */ } }
  return chromium.launch();
}
const browser = await launch();
const failures: string[] = [];
let checks = 0;
async function check(name: string, run: () => Promise<void>) {
  checks++;
  try { await run(); console.log(`  ok    ${name}`); } catch (error) { failures.push(name); console.log(`  FAIL  ${name}\n        ${String(error instanceof Error ? error.message : error).split('\n').slice(0, 6).join('\n        ')}`); }
}
/** A page that fails the test when the site logs an error or asks for something that does not exist. */
async function open(context: BrowserContext, address: string, expectMissing = false): Promise<{ page: Page; problems: string[] }> {
  const page = await context.newPage(), problems: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error' && !(expectMissing && /404/.test(message.text()))) problems.push(`console: ${message.text()}`); });
  page.on('pageerror', (error) => problems.push(`script: ${error.message}`));
  page.on('response', (response) => { if (response.status() >= 400 && !(expectMissing && response.url() === address)) problems.push(`${response.status()} ${response.url()}`); });
  // A request that is dropped because the reader moved on to another page is not a fault.
  page.on('requestfailed', (request) => { if (request.failure()?.errorText !== 'net::ERR_ABORTED') problems.push(`failed: ${request.url()}`); });
  await page.goto(address, { waitUntil: 'networkidle' });
  return { page, problems };
}
/** The faces of the open 4 that a page uses, as "weight stretch". */
const fours = (page: Page) => page.evaluate(() => document.fonts.ready.then(() => [...document.fonts].filter((face) => face.family.includes('Title Four') && face.status === 'loaded').map((face) => `${face.weight} ${face.stretch}`).sort()));

const VIEWS = [{ name: 'desktop', width: 1440, height: 900 }, { name: 'tablet', width: 820, height: 1100 }, { name: 'phone', width: 390, height: 844 }];
const PAGES = [
  { name: 'home', path: '' },
  { name: 'notes', path: 'notes/' },
  { name: 'column', path: 'notes/columns/ddca/' },
  { name: 'note-maths', path: 'notes/ddca-lec-12-supplement/' },
  { name: 'note-diagram', path: 'notes/ddca-lec-04/' },
  { name: 'projects', path: 'projects/' },
  { name: 'project', path: 'projects/five-stage-mips-processor/' },
  { name: 'project-page', path: 'projects/ipod-shuffle-manager/architecture/' },
];

console.log(`Browser checks against ${home}`);
for (const view of VIEWS) for (const theme of ['light', 'dark'] as const) for (const lang of ['zh', 'en'] as const) {
  // Every combination is checked for layout and accessibility; screenshots are kept for one language per theme.
  const context = await browser.newContext({ viewport: { width: view.width, height: view.height }, colorScheme: theme, locale: lang === 'zh' ? 'zh-CN' : 'en-GB', reducedMotion: 'reduce' });
  for (const entry of PAGES) await check(`${view.name} ${theme} ${lang} ${entry.name}`, async () => {
    const { page, problems } = await open(context, `${home}${lang}/${entry.path}`);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), theme, 'theme follows the system');
    // Diagrams are drawn when they come near the screen.
    if (await page.locator('[data-mermaid]').count()) { await page.locator('[data-mermaid]').first().scrollIntoViewIfNeeded(); await page.waitForSelector('[data-mermaid] svg'); await page.evaluate(() => scrollTo(0, 0)); }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(overflow <= 0, `the page is ${overflow}px wider than the screen`);
    assert.equal(await page.locator('h1').count(), 1, 'one h1');
    // One rule is off: a table heading that holds only a formula counts as "empty" for axe, because it looks at the
    // visible text. KaTeX gives the formula to screen readers as MathML, so such a heading does have a name.
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).disableRules(['empty-table-header']).analyze();
    assert.deepEqual(axe.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.nodes[0]?.target.join(' ')}`), [], 'axe');
    assert.deepEqual(problems, [], 'no errors and no missing files');
    if ((theme === 'light') === (lang === 'zh')) await page.screenshot({ path: path.join(shots, `${entry.name}-${view.name}-${theme}-${lang}.png`), fullPage: true });
    await page.close();
  });
  await context.close();
}

// Behaviour ----------------------------------------------------------------------------------------------------------

const desktop = { viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' as const };
await check('every picture named in a note is shown, in both languages', async () => {
  const context = await browser.newContext(desktop), page = await context.newPage(), lost: string[] = [];
  let pictures = 0;
  for (const column of ['ddca', 'csapp']) for (const entry of readdirSync(`content/notes/${column}`, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = `content/notes/${column}/${entry.name}`, meta = JSON.parse(readFileSync(`${dir}/meta.json`, 'utf8')) as { slug: string; draft?: boolean };
    if (meta.draft) continue;
    for (const lang of ['zh', 'en']) {
      const names = [...readFileSync(`${dir}/${lang}.md`, 'utf8').matchAll(/\]\(assets\/([^\s)]+)\.\w+/g)].map((m) => m[1]!);
      pictures += names.length;
      await page.goto(`${home}${lang}/notes/${meta.slug}/`);
      const shown = await page.evaluate(async () => {
        const images = [...document.querySelectorAll<HTMLImageElement>('.prose img')];
        for (const image of images) image.loading = 'eager';
        await Promise.all(images.map((image) => image.decode().catch(() => undefined)));
        return images.map((image) => image.naturalWidth > 0 && image.getBoundingClientRect().width > 30 ? image.currentSrc : '');
      });
      names.forEach((name, i) => { if (!shown[i]?.includes(name)) lost.push(`${lang} ${meta.slug}: ${name}`); });
      if (shown.length !== names.length) lost.push(`${lang} ${meta.slug}: ${names.length} pictures in the text, ${shown.length} on the page`);
    }
  }
  assert.deepEqual(lost, []); assert.ok(pictures > 0);
  await context.close();
});
await check('the root address opens the language of the browser, then the language used last', async () => {
  const zh = await browser.newContext({ ...desktop, locale: 'zh-CN' }), en = await browser.newContext({ ...desktop, locale: 'en-US' });
  const a = await open(zh, home), b = await open(en, home);
  assert.equal(a.page.url(), `${home}zh/`); assert.equal(b.page.url(), `${home}en/`);
  await b.page.locator('.lang-switch').click(); await b.page.waitForURL(`${home}zh/`);
  await b.page.goto(home); await b.page.waitForURL(`${home}zh/`);
  assert.deepEqual([...a.problems, ...b.problems], []);
  await zh.close(); await en.close();
});
await check('the language switch keeps the page, the theme switch is remembered', async () => {
  const context = await browser.newContext({ ...desktop, colorScheme: 'light' }), { page } = await open(context, `${home}zh/notes/ddca-lec-05-06/`);
  const article = async () => ({ title: await page.locator('h1').innerText(), lang: await page.locator('.prose').getAttribute('lang'), nav: await page.locator('header nav').first().innerText() });
  const zh = await article();
  await page.locator('.lang-switch').click(); await page.waitForURL(`${home}en/notes/ddca-lec-05-06/`);
  const en = await article();
  // Interface and article change together.
  assert.match(zh.lang!, /^zh/); assert.match(en.lang!, /^en/); assert.match(zh.title, /[\u4e00-\u9fff]/); assert.doesNotMatch(en.title, /[\u4e00-\u9fff]/); assert.notEqual(zh.nav, en.nav);
  assert.equal(await page.locator('.fallback-note').count(), 0);
  await page.locator('[data-theme-toggle]').click();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
  await page.reload();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
  await context.close();
});
for (const [lang, query, expected] of [['zh', '流水线', /流水线/], ['en', 'pipeline hazard', /pipelin/i], ['zh', 'cache', /cache|缓存/i], ['en', 'two\'s complement', /CSAPP_LEC02/]] as const) {
  await check(`search in ${lang} for “${query}”`, async () => {
    const context = await browser.newContext(desktop), { page, problems } = await open(context, `${home}${lang}/`);
    await page.locator('[data-search-open]').click();
    const dialog = page.locator('#search-dialog');
    await dialog.waitFor({ state: 'visible' });
    // The reported fault: two controls that look like "close". There must be exactly one, and no browser-made clear button.
    assert.equal(await dialog.locator('button:visible').count(), 1, 'one button in the dialog');
    assert.equal(await dialog.locator('input').getAttribute('type'), 'text');
    await dialog.locator('input').fill(query);
    await dialog.locator('[role=option]').first().waitFor();
    const titles = await dialog.locator('[role=option]').allInnerTexts();
    assert.ok(titles.length > 0 && titles.some((text) => expected.test(text)), `results mention the query: ${titles.slice(0, 3).join(' | ')}`);
    assert.ok(await dialog.locator('mark').count() > 0, 'matches are highlighted');
    await page.screenshot({ path: path.join(shots, `search-${lang}-${query.replace(/\W+/g, '-')}.png`) });
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowUp');
    const first = await dialog.locator('[role=option]').first().getAttribute('href');
    await page.keyboard.press('Enter');
    await page.waitForURL(new URL(first!, origin).href);
    assert.deepEqual(problems, []);
    await context.close();
  });
}
await check('search opens with Ctrl+K and /, closes with Esc and with its button, and says when nothing is found', async () => {
  const context = await browser.newContext(desktop), { page } = await open(context, `${home}en/notes/`), dialog = page.locator('#search-dialog');
  await page.keyboard.press('Control+k'); await dialog.waitFor({ state: 'visible' });
  await dialog.locator('input').fill('zzzzqqqq'); await page.waitForFunction(() => document.querySelector('.search-state')?.textContent === 'Nothing found');
  await page.keyboard.press('Escape'); await dialog.waitFor({ state: 'hidden' });
  await page.keyboard.press('/'); await dialog.waitFor({ state: 'visible' });
  await dialog.locator('[data-search-close]').click(); await dialog.waitFor({ state: 'hidden' });
  await context.close();
});
await check('search on a phone: the close control is a word, not a key', async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }), { page } = await open(context, `${home}zh/`);
  await page.locator('[data-search-open]').tap();
  await page.locator('#search-dialog input').fill('状态机');
  await page.locator('#search-dialog [role=option]').first().waitFor();
  assert.equal((await page.locator('[data-search-close]').innerText()).trim(), '关闭');
  await page.screenshot({ path: path.join(shots, 'search-phone-zh.png') });
  await context.close();
});
await check('notes can be filtered by series and by tag, and a tag link opens the filtered list', async () => {
  const context = await browser.newContext(desktop), { page } = await open(context, `${home}en/notes/`), rows = page.locator('#note-list > li:visible');
  const total = await rows.count();
  await page.locator('.filter-chips [data-column=csapp]').click();
  const csapp = await rows.count();
  assert.ok(csapp > 0 && csapp < total, `${csapp} of ${total}`);
  assert.match(page.url(), /column=csapp/);
  await page.locator('.note-filter select').selectOption({ index: 1 });
  assert.ok(await rows.count() <= csapp);
  await page.screenshot({ path: path.join(shots, 'notes-filter-en.png') });
  await page.goto(`${home}en/notes/ddca-lec-12-supplement/`);
  const tag = page.locator('.article-header a.tag').first(), label = (await tag.innerText()).trim();
  await tag.click(); await page.waitForURL(/\/en\/notes\/\?tag=/);
  assert.ok(await rows.count() > 0 && await rows.count() < total);
  assert.ok((await page.locator('.note-filter select option:checked').innerText()).startsWith(label));
  await context.close();
});
await check('a note shows maths, highlighted code, a contents list, its neighbours and a figure that opens', async () => {
  const context = await browser.newContext(desktop), { page, problems } = await open(context, `${home}en/notes/ddca-lec-12-supplement/`);
  assert.ok(await page.locator('.prose .katex').count() > 5, 'maths is typeset');
  assert.equal(await page.locator('.prose .katex-error, .prose .math-error').count(), 0);
  assert.ok(await page.locator('.toc a').count() >= 3);
  assert.ok(await page.locator('.neighbours a').count() >= 1);
  const figure = page.locator('.prose a.zoom').first();
  await figure.scrollIntoViewIfNeeded(); await figure.click();
  await page.waitForSelector('.pswp--open');
  await page.screenshot({ path: path.join(shots, 'figure-viewer.png') });
  await page.keyboard.press('Escape'); await page.waitForSelector('.pswp', { state: 'detached' });
  await page.goto(`${home}en/notes/csapp-lec-10/`, { waitUntil: 'networkidle' });
  assert.ok(await page.locator('.prose .code-pre').count() > 5, 'code blocks are shown');
  await page.locator('.code-copy').first().waitFor();
  await page.locator('.toc a').nth(2).click();
  assert.ok(new URL(page.url()).hash.length > 1);
  assert.deepEqual(problems, []);
  await context.close();
});
await check('project documentation: page navigation and download facts', async () => {
  const context = await browser.newContext(desktop), { page } = await open(context, `${home}en/projects/qq-cli-bridge/`);
  assert.equal(await page.locator('.docs-nav li a[aria-current=page]').count(), 1);
  assert.ok(await page.locator('.release-facts').innerText().then((text) => /SHA-256/.test(text)));
  await page.locator('.neighbours .next').click();
  await page.waitForURL(/\/en\/projects\/qq-cli-bridge\/[a-z-]+\/$/);
  assert.equal(await page.locator('.docs-nav li a[aria-current=page]').count(), 1);
  await context.close();
});
await check('an unknown address shows the not-found page in the language of the address', async () => {
  const context = await browser.newContext(desktop), { page, problems } = await open(context, `${home}en/notes/no-such-note/`, true);
  assert.equal((await page.locator('h1').allInnerTexts()).join(), 'Instruction Fetch Fault');
  assert.match(await page.locator('.fault').innerText(), /EXCEPTION 404[\s\S]*Exception handler:\s*KIM CHAEWON[\s\S]*Cause:\s*Unknown page address[\s\S]*Recovery:\s*Flush pipeline/);
  assert.ok(await page.locator('.fault-picture').evaluate((image: HTMLImageElement) => image.decode().then(() => image.naturalWidth > 0)), 'the picture is shown');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0);
  assert.deepEqual(await fours(page), ['700 122%', '800 118%'], 'the 4 of the name and of the number');
  await page.screenshot({ path: path.join(shots, 'not-found.png') });
  assert.match(await page.locator('[data-home]').innerText(), /^Flush Pipeline & Return Home/);
  await page.locator('[data-home]').click(); await page.waitForURL(`${home}en/`);
  assert.deepEqual(problems, []);
  const other = await open(context, `${home}zh/no-such-page/`, true);
  await other.page.locator('[data-home]').click(); await other.page.waitForURL(`${home}zh/`);
  assert.deepEqual(other.problems, []);
  await context.close();
});
await check('the name is whole in the header and fills two lines of one width on the home page', async () => {
  for (const width of [320, 360, 390, 430, 520, 521, 600, 601, 820, 1280]) for (const lang of ['zh', 'en']) {
    const context = await browser.newContext({ viewport: { width, height: 800 } }), { page } = await open(context, `${home}${lang}/`);
    const name = await page.locator('.site-name').evaluate((el) => ({ text: el.textContent, cut: el.scrollWidth > el.clientWidth, lines: el.getClientRects().length }));
    assert.deepEqual([name.text, name.cut, name.lines], ['LOVE4KIMCHAEWON', false, 1], `header name at ${width}px`);
    // Nothing in the header lies on top of anything else, and nothing hangs over the edge of the screen.
    const boxes = await page.locator('.site-name, .avatar, .nav-links a, .nav-actions > *').evaluateAll((els) => els.map((el) => { const box = el.getBoundingClientRect(); return [box.left, box.top, box.right, box.bottom] as const; }));
    for (const [i, a] of boxes.entries()) {
      assert.ok(a[0] >= 0 && a[2] <= width, `part ${i} of the header leaves the screen at ${width}px (${lang})`);
      for (const b of boxes.slice(i + 1)) assert.ok(a[2] <= b[0] + .5 || b[2] <= a[0] + .5 || a[3] <= b[1] + .5 || b[3] <= a[1] + .5, `parts of the header overlap at ${width}px (${lang})`);
    }
    const lines = await page.locator('.hero-title span').evaluateAll((spans) => spans.map((span) => { const range = document.createRange(); range.selectNodeContents(span); return [span.textContent, range.getBoundingClientRect().width] as const; }));
    assert.deepEqual(lines.map(([text]) => text), ['LOVE4', 'KIMCHAEWON']);
    assert.ok(Math.abs(lines[0]![1] - lines[1]![1]) < lines[1]![1] * .01, `title lines at ${width}px: ${lines.map(([, w]) => w.toFixed(1)).join(' and ')}`);
    // The title and the name in the header each have a 4 of their own, matched to their weight and stretch.
    assert.deepEqual(await fours(page), ['700 118%', width <= 600 ? '700 96%' : '700 122%'].sort(), `the 4 of the title and of the name at ${width}px (${lang})`);
    await context.close();
  }
});
await check('the picture on the home page moves, can be paused, and stands still for readers who ask for less motion', async () => {
  const moving = await browser.newContext({ viewport: { width: 1280, height: 860 } }), { page } = await open(moving, `${home}en/`);
  const source = () => page.locator('.hero-picture img').evaluate((image: HTMLImageElement) => image.decode().then(() => image.currentSrc));
  assert.match(await source(), /\.gif$/);
  assert.equal(await page.locator('.hero-picture').evaluate((el) => Math.round(el.getBoundingClientRect().width)), 430);
  await page.locator('.picture-toggle').click();
  assert.match(await source(), /\.webp$/);
  await page.locator('.picture-toggle').click();
  assert.match(await source(), /\.gif$/);
  // The button is always there, below the picture and clear of everything around it, at every size of the screen.
  for (const width of [1440, 1280, 820, 720, 390, 320]) for (const lang of ['zh', 'en']) {
    await page.setViewportSize({ width, height: 860 }); await page.goto(`${home}${lang}/`);
    const at = await page.evaluate(() => { const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect(); return { image: box('.hero-picture img'), button: box('.picture-toggle'), text: box('.hero-text'), entries: box('.entries') }; });
    assert.ok(at.button.top >= at.image.bottom && at.button.bottom <= at.entries.top && at.button.left >= at.text.right, `the button touches something at ${width}px (${lang})`);
    assert.ok(at.button.right <= width && at.button.width >= 24 && at.button.height >= 24, `the button is cut off or too small at ${width}px (${lang})`);
  }
  await moving.close();
  const calm = await browser.newContext(desktop), still = await open(calm, `${home}en/`);
  assert.match(await still.page.locator('.hero-picture img').evaluate((image: HTMLImageElement) => image.decode().then(() => image.currentSrc)), /\.webp$/);
  await calm.close();
});
await check('the heart in the footer shows a notification that closes by itself, by its button and by Escape', async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 860 } }), { page, problems } = await open(context, `${home}zh/`);
  const heart = page.locator('[data-approve]'), toast = page.locator('#approved');
  assert.equal(await heart.evaluate((el) => el.tagName), 'BUTTON');
  assert.ok(await heart.getAttribute('aria-label'));
  assert.ok(await toast.isHidden());
  await heart.click();
  await toast.waitFor({ state: 'visible' });
  assert.match(await toast.innerText(), /Chaewon notification[\s\S]*CHAEWON APPROVED\.[\s\S]*All checks passed\./);
  const picture = await toast.locator('img').evaluate((image: HTMLImageElement) => image.decode().then(() => ({ src: image.currentSrc, ratio: image.naturalWidth / image.naturalHeight, shown: image.getBoundingClientRect().width / image.getBoundingClientRect().height, width: image.getBoundingClientRect().width })));
  assert.match(picture.src, /\.gif$/);
  assert.ok(Math.abs(picture.ratio - picture.shown) < .02 && picture.width >= 200, 'the picture keeps its shape and is large enough to read');
  assert.equal(page.url(), `${home}zh/`);
  await page.screenshot({ path: path.join(shots, 'approved.png') });
  await page.keyboard.press('Escape');
  await toast.waitFor({ state: 'hidden' });
  await heart.click(); await toast.waitFor({ state: 'visible' });
  await page.waitForTimeout(2500);
  // A second click starts over: one notification, and five more seconds from now.
  await heart.click();
  assert.equal(await page.locator('.toast').count(), 1);
  await page.waitForTimeout(3500);
  assert.ok(await toast.isVisible(), 'a second click restarts the countdown');
  await toast.waitFor({ state: 'hidden', timeout: 3000 });
  await heart.click(); await toast.waitFor({ state: 'visible' });
  await page.locator('[data-approve-close]').click();
  await toast.waitFor({ state: 'hidden' });
  assert.deepEqual(problems, []);
  await context.close();
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), small = await open(phone, `${home}en/`);
  await small.page.locator('[data-approve]').click();
  await small.page.locator('#approved').waitFor({ state: 'visible' });
  const box = await small.page.locator('#approved').boundingBox();
  assert.ok(box && box.x >= 0 && box.x + box.width <= 390, 'the notification fits a phone');
  assert.match(await small.page.locator('#approved img').evaluate((image: HTMLImageElement) => image.decode().then(() => image.currentSrc)), /\.webp$/);
  await small.page.screenshot({ path: path.join(shots, 'approved-phone.png') });
  await phone.close();
});
await check('without JavaScript the pages can still be read and navigated', async () => {
  const context = await browser.newContext({ ...desktop, javaScriptEnabled: false }), { page } = await open(context, `${home}zh/notes/`);
  assert.equal(await page.locator('#note-list > li:visible').count(), await page.locator('#note-list > li').count());
  assert.equal(await page.locator('[data-search-open]:visible, [data-theme-toggle]:visible, .note-filter:visible').count(), 0, 'controls that need scripts are hidden');
  await page.locator('#note-list h3 a').first().click();
  assert.ok(await page.locator('.prose p').count() > 3);
  await page.goto(home); await page.waitForURL(`${home}zh/`);
  await context.close();
});
await check('the keyboard reaches everything: skip link first, then a visible focus ring', async () => {
  const context = await browser.newContext(desktop), { page } = await open(context, `${home}en/`);
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.className), 'skip-link');
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  assert.notEqual(await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle), 'none');
  await context.close();
});

await browser.close();
server.close();
console.log(failures.length ? `\n${failures.length} of ${checks} browser checks failed.` : `\nAll ${checks} browser checks passed. Screenshots are in test-results/.`);
process.exit(failures.length ? 1 : 0);
