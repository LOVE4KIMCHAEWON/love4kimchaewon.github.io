/** Full-screen viewer for figures: swipe, pinch, keyboard and captions. PhotoSwipe is loaded when a figure is first opened. */
import type { SlideData } from 'photoswipe';

type Say = (zh: string, en: string) => string;
interface Slide extends SlideData { caption: string }

function slideOf(link: HTMLAnchorElement): Slide {
  const image = link.querySelector('img');
  return {
    src: link.href, width: Number(link.dataset.width) || image?.naturalWidth || 1600, height: Number(link.dataset.height) || image?.naturalHeight || 1200,
    alt: image?.alt ?? '', element: link, ...(image?.currentSrc ? { msrc: image.currentSrc } : {}),
    caption: (link.closest('figure')?.querySelector('figcaption')?.innerText ?? '').trim(),
  };
}

async function open(links: HTMLAnchorElement[], index: number, say: Say) {
  const [{ default: PhotoSwipe }] = await Promise.all([import('photoswipe'), import('../styles/viewer.css')]);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, slides = links.map(slideOf);
  const viewer = new PhotoSwipe({
    dataSource: slides, index, bgOpacity: 1, loop: slides.length > 2, wheelToZoom: true, showHideAnimationType: calm ? 'none' : 'zoom', ...(calm ? { zoomAnimationDuration: false as const } : {}),
    paddingFn: (size) => (size.x < 700 ? { top: 56, bottom: 96, left: 0, right: 0 } : { top: 56, bottom: 88, left: 64, right: 64 }),
    closeTitle: say('关闭 (Esc)', 'Close (Esc)'), zoomTitle: say('缩放', 'Zoom'), arrowPrevTitle: say('上一张', 'Previous'), arrowNextTitle: say('下一张', 'Next'), errorMsg: say('图片无法载入', 'The picture could not be loaded'),
    mainClass: 'viewer',
  });
  viewer.on('uiRegister', () => viewer.ui?.registerElement({
    name: 'caption', order: 9, isButton: false, appendTo: 'root',
    onInit: (element) => {
      element.setAttribute('aria-live', 'polite');
      viewer.on('change', () => {
        const slide = viewer.currSlide?.data as Slide | undefined, [title = '', ...rest] = (slide?.caption ?? '').split('\n');
        const line = (tag: string, text: string) => { const node = document.createElement(tag); node.textContent = text; return node; };
        element.replaceChildren(...(title ? [line('strong', title)] : []), ...(rest.join(' ').trim() ? [line('span', rest.join(' '))] : []));
      });
    },
  }));
  viewer.on('afterInit', () => viewer.element?.setAttribute('aria-label', say('图片查看器', 'Picture viewer')));
  viewer.init();
}

export function startViewer(links: HTMLAnchorElement[], say: Say) {
  links.forEach((link, index) => link.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button) return;
    event.preventDefault();
    open(links, index, say).catch(() => { location.href = link.href; });
  }));
}
