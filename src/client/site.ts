/** Behaviour of the site. Every page can be read without it; it adds search, the image viewer and small comforts. */
import { buildIndex, search, type Hit, type Index, type Part, type SearchDoc } from '../lib/search.ts';
import { startViewer } from './viewer.ts';

const root = document.documentElement, lang = root.lang.startsWith('zh') ? 'zh' : 'en';
const say = (zh: string, en: string) => (lang === 'zh' ? zh : en);
const all = <T extends Element>(selector: string, from: ParentNode = document) => [...from.querySelectorAll<T>(selector)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Theme ------------------------------------------------------------------------------------------------------------

for (const button of all('[data-theme-toggle]')) button.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  const change = () => { root.dataset.theme = next; window.dispatchEvent(new Event('site-theme')); };
  if (document.startViewTransition && !calm.matches) document.startViewTransition(change); else change();
  try { localStorage.setItem('site-theme', next); } catch { /* the choice lasts for this page only */ }
});

// The moving picture on the home page can be stopped ------------------------------------------------------------------

for (const figure of all<HTMLElement>('[data-moving]')) {
  const still = figure.querySelector('source'), button = figure.querySelector<HTMLButtonElement>('button');
  if (!still || !button) continue;
  // The still is a <source> that applies when the system asks for less motion. The button makes it apply always, or never.
  const set = (stopped: boolean) => {
    still.media = stopped ? 'all' : 'not all';
    button.setAttribute('aria-pressed', String(stopped));
    button.setAttribute('aria-label', stopped ? button.dataset.play! : button.dataset.pause!);
  };
  button.setAttribute('aria-pressed', String(calm.matches));
  if (calm.matches) button.setAttribute('aria-label', button.dataset.play!);
  button.addEventListener('click', () => set(button.getAttribute('aria-pressed') !== 'true'));
}

// The heart in the footer ------------------------------------------------------------------------------------------

const toast = document.querySelector<HTMLElement>('#approved'), heart = document.querySelector<HTMLButtonElement>('[data-approve]');
if (toast && heart) {
  const picture = toast.querySelector('img')!, address = () => (calm.matches && picture.dataset.still) || picture.dataset.src!;
  let timer = 0, round = 0;
  const close = () => { clearTimeout(timer); round++; toast.hidden = true; toast.classList.remove('counting'); heart.setAttribute('aria-expanded', 'false'); };
  const show = async () => {
    // One notification, however often the heart is pressed: it starts again from the beginning.
    close();
    const mine = round;
    picture.removeAttribute('src'); picture.src = address();
    toast.hidden = false; heart.setAttribute('aria-expanded', 'true');
    // The five seconds count from the moment the picture can be seen.
    await picture.decode().catch(() => undefined);
    if (mine !== round) return;
    void toast.offsetWidth; toast.classList.add('counting');
    timer = window.setTimeout(close, 5000);
  };
  heart.setAttribute('aria-expanded', 'false');
  heart.addEventListener('click', () => void show());
  // Fetch the picture as soon as the heart is approached, so the answer is prompt.
  heart.addEventListener('pointerenter', () => { new Image().src = address(); }, { once: true });
  toast.querySelector('[data-approve-close]')!.addEventListener('click', close);
  addEventListener('keydown', (event) => { if (event.key === 'Escape' && !toast.hidden && !document.querySelector('dialog[open]')) close(); });
}

// Reading ----------------------------------------------------------------------------------------------------------

if (matchMedia('(max-width: 900px)').matches) for (const details of all<HTMLDetailsElement>('[data-responsive-details]')) details.open = false;

for (const figure of all('.prose .code')) {
  const code = figure.querySelector('pre code'), caption = figure.querySelector('figcaption');
  if (!code || !caption) continue;
  const button = document.createElement('button'), label = say('复制', 'Copy');
  button.type = 'button'; button.className = 'code-copy'; button.textContent = label;
  button.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(code.textContent ?? ''); button.textContent = say('已复制', 'Copied'); }
    catch { getSelection()?.selectAllChildren(code); button.textContent = say('已选中，请按 Ctrl+C', 'Selected, press Ctrl+C'); }
    setTimeout(() => { button.textContent = label; }, 1800);
  });
  caption.append(button);
}

// Long formulas and code lines scroll sideways; the keyboard must be able to reach them.
for (const box of all<HTMLElement>('.prose .math-block, .prose pre')) if (box.scrollWidth > box.clientWidth) box.tabIndex = 0;

const toc = new Map(all<HTMLAnchorElement>('.toc a[href^="#"]').map((link) => [decodeURIComponent(link.hash.slice(1)), link]));
if (toc.size) {
  const headings = [...toc.keys()].map((id) => document.getElementById(id)).filter((h) => !!h);
  let queued = false;
  const mark = () => {
    queued = false;
    const line = innerHeight * .28, atEnd = scrollY + innerHeight >= document.body.scrollHeight - 4;
    const current = atEnd ? headings.at(-1) : headings.findLast((h) => h.getBoundingClientRect().top <= line) ?? headings[0];
    for (const [id, link] of toc) if (id === current?.id) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true });
  mark();
}

// List of notes: show one column or one tag --------------------------------------------------------------------------

const filter = document.querySelector<HTMLElement>('[data-note-filter]');
if (filter) {
  const rows = all<HTMLElement>(`#${filter.dataset.noteFilter} > li`), chips = all<HTMLButtonElement>('[data-column]', filter), tags = filter.querySelector<HTMLSelectElement>('select')!;
  const count = filter.querySelector<HTMLElement>('[data-count]')!, empty = document.querySelector<HTMLElement>('[data-filter-empty]');
  const params = new URLSearchParams(location.search);
  let column = chips.some((chip) => chip.dataset.column === params.get('column')) ? params.get('column')! : '';
  if ([...tags.options].some((option) => option.value === params.get('tag'))) tags.value = params.get('tag')!;
  const apply = (record: boolean) => {
    let shown = 0;
    for (const row of rows) {
      const match = (!column || row.dataset.column === column) && (!tags.value || row.dataset.tags!.split(' ').includes(tags.value));
      row.hidden = !match;
      if (match) shown++;
    }
    for (const chip of chips) chip.setAttribute('aria-pressed', String(chip.dataset.column === column));
    count.textContent = count.dataset.template!.replace('{n}', String(shown));
    if (empty) empty.hidden = shown > 0;
    if (record) {
      const url = new URL(location.href);
      if (column) url.searchParams.set('column', column); else url.searchParams.delete('column');
      if (tags.value) url.searchParams.set('tag', tags.value); else url.searchParams.delete('tag');
      history.replaceState(null, '', url);
    }
  };
  for (const chip of chips) chip.addEventListener('click', () => { column = chip.dataset.column!; apply(true); });
  tags.addEventListener('change', () => apply(true));
  filter.querySelector('[data-reset]')?.addEventListener('click', () => { column = ''; tags.value = ''; apply(true); });
  filter.hidden = false;
  apply(false);
  // A tag was chosen on another page: bring the filtered list into view.
  if (params.get('tag') && tags.value) filter.scrollIntoView({ block: 'start' });
}

// Search -----------------------------------------------------------------------------------------------------------

const dialog = document.querySelector<HTMLDialogElement>('#search-dialog');
if (dialog) {
  const input = dialog.querySelector('input')!, list = dialog.querySelector('ul')!, state = dialog.querySelector<HTMLElement>('.search-state')!;
  let chosen = -1, timer = 0, index: Promise<Index> | undefined;
  // The index is one static file per language. It is fetched once, when search is first opened.
  const load = () => (index ??= fetch(dialog.dataset.index!).then(async (response) => {
    if (!response.ok) throw new Error(String(response.status));
    return buildIndex(await response.json() as SearchDoc[]);
  }).catch((error: unknown) => { index = undefined; throw error; }));
  const options = () => all<HTMLAnchorElement>('a', list);
  const choose = (at: number) => {
    const links = options();
    chosen = links.length ? (at + links.length) % links.length : -1;
    links.forEach((link, i) => link.setAttribute('aria-selected', String(i === chosen)));
    links[chosen]?.scrollIntoView({ block: 'nearest' });
    if (chosen >= 0) input.setAttribute('aria-activedescendant', links[chosen]!.id); else input.removeAttribute('aria-activedescendant');
  };
  const parts = (tag: string, className: string, value: Part[]) => {
    const element = document.createElement(tag); element.className = className;
    for (const part of value) { if (part.hit) { const mark = document.createElement('mark'); mark.textContent = part.text; element.append(mark); } else element.append(part.text); }
    return element;
  };
  const show = (hits: Hit[]) => {
    list.replaceChildren(...hits.map((hit, i) => {
      const item = document.createElement('li'), link = document.createElement('a'), kind = document.createElement('span');
      item.role = 'presentation'; link.role = 'option'; link.id = `search-option-${i}`; link.tabIndex = -1; link.href = hit.href; link.dataset.section = hit.section;
      kind.className = 'kind'; kind.textContent = hit.label;
      link.append(parts('strong', 'title', hit.title), kind, parts('span', 'excerpt', hit.excerpt));
      link.addEventListener('pointermove', () => { if (chosen !== i) choose(i); });
      item.append(link);
      return item;
    }));
    input.setAttribute('aria-expanded', String(hits.length > 0));
    choose(hits.length ? 0 : -1);
  };
  const look = async () => {
    const q = input.value.trim();
    if (!q) { show([]); state.textContent = state.dataset.idle!; return; }
    dialog.classList.add('busy');
    try {
      const { total, hits } = search(await load(), q);
      if (q !== input.value.trim()) return;
      show(hits);
      state.textContent = !total ? state.dataset.none! : total > hits.length ? state.dataset.more!.replace('{shown}', String(hits.length)).replace('{total}', String(total)) : '';
    } catch { show([]); state.textContent = state.dataset.failed!; }
    finally { dialog.classList.remove('busy'); }
  };
  const open = () => {
    if (dialog.open) return;
    dialog.showModal(); input.select();
    if (!list.childElementCount) state.textContent = state.dataset.idle!;
    load().catch(() => { /* reported when a search is made */ });
  };
  input.addEventListener('input', () => { clearTimeout(timer); timer = window.setTimeout(look, 90); });
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') { event.preventDefault(); choose(chosen + 1); }
    if (event.key === 'ArrowUp') { event.preventDefault(); choose(chosen - 1); }
    if (event.key === 'Enter' && event.target === input && !event.isComposing) { const link = options()[chosen]; if (link) { event.preventDefault(); link.click(); } }
  });
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  dialog.querySelector('[data-search-close]')!.addEventListener('click', () => dialog.close());
  for (const opener of all('[data-search-open]')) opener.addEventListener('click', open);
  addEventListener('keydown', (event) => {
    const typing = (event.target as HTMLElement).closest?.('input, textarea, select, [contenteditable]');
    if (((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') || (event.key === '/' && !typing)) { event.preventDefault(); open(); }
  });
}

// Pictures and diagrams --------------------------------------------------------------------------------------------

startViewer(all<HTMLAnchorElement>('a.zoom'), say);

const diagrams = all<HTMLElement>('[data-mermaid]');
if (diagrams.length) {
  const sources = diagrams.map((element) => element.querySelector('pre')?.textContent ?? '');
  const draw = async () => {
    const { default: mermaid } = await import('mermaid'), dark = root.dataset.theme === 'dark', css = getComputedStyle(document.body), color = (name: string) => css.getPropertyValue(name).trim();
    // Strict mode: no HTML labels, no scripts, no click handlers from the diagram source.
    mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'base', fontFamily: css.fontFamily, themeVariables: { darkMode: dark, background: color('--surface'), primaryColor: color('--surface-2'), primaryTextColor: color('--text'), primaryBorderColor: color('--control'), lineColor: color('--muted'), textColor: color('--text'), secondaryColor: color('--surface-3'), tertiaryColor: color('--surface'), fontSize: '15px' } });
    for (const [i, element] of diagrams.entries()) {
      const source = element.querySelector('pre');
      try {
        const { svg } = await mermaid.render(`diagram-${i}-${Date.now()}`, sources[i]!);
        let holder = element.querySelector<HTMLElement>('.diagram-drawing');
        if (!holder) { holder = document.createElement('div'); holder.className = 'diagram-drawing'; element.prepend(holder); }
        holder.innerHTML = svg; if (source) source.hidden = true;
        // The drawing is an image to assistive technology; its caption, when it has one, is its name.
        holder.querySelector('svg')?.setAttribute('aria-label', element.querySelector('figcaption')?.textContent?.trim() || say('示意图', 'Diagram'));
      } catch { if (source) source.hidden = false; }
    }
  };
  const soon = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { soon.disconnect(); void draw(); addEventListener('site-theme', () => void draw()); } }, { rootMargin: '600px' });
  for (const element of diagrams) soon.observe(element);
}
