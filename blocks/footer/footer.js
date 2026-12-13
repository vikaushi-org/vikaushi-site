import { loadSections } from '../../scripts/aem.js';
import { BRAND_LOGO, decorateMain } from '../../scripts/scripts.js';

/**
 * Loads the footer fragment. Metadata-independent: /content first (local
 * preview), then the site root (DA / Edge Delivery). Relative image paths are
 * resolved against the fragment URL so they work on nested pages too.
 * @returns {Promise<HTMLElement|null>} decorated fragment root
 */
async function loadFooterFragment() {
  let resp = await fetch('/content/footer.plain.html');
  if (!resp.ok) resp = await fetch('/footer.plain.html');
  if (!resp.ok) return null;
  const main = document.createElement('main');
  main.innerHTML = await resp.text();
  main.querySelectorAll('img[src]').forEach((img) => {
    img.src = new URL(img.getAttribute('src'), resp.url).href;
  });
  decorateMain(main);
  await loadSections(main);
  return main;
}

/**
 * Builds the brand link: logo image from the fragment (falls back to the
 * shared inline mark) and the brand name split over two lines.
 * @param {HTMLAnchorElement} anchor brand link from the fragment
 */
function buildBrand(anchor) {
  const img = anchor.querySelector('img');
  const label = anchor.textContent.trim() || img?.alt || '';
  anchor.className = 'footer-brand-link';
  if (!img) {
    anchor.innerHTML = BRAND_LOGO;
    return;
  }
  const icon = document.createElement('span');
  icon.className = 'nav-logo-icon';
  icon.setAttribute('aria-hidden', 'true');
  img.alt = '';
  icon.append(img);
  const text = document.createElement('span');
  text.className = 'nav-logo-text';
  const [first, ...rest] = label.split(/\s+/);
  text.append(first || '');
  if (rest.length) text.append(document.createElement('br'), rest.join(' '));
  anchor.replaceChildren(icon, text);
  if (anchor.tagName === 'A') anchor.setAttribute('aria-label', label);
}

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  const fragment = await loadFooterFragment();
  if (!fragment) return;

  block.textContent = '';
  const footer = document.createElement('div');
  while (fragment.firstElementChild) footer.append(fragment.firstElementChild);

  // Label sections
  const sections = footer.querySelectorAll(':scope > .section');
  if (sections.length >= 2) {
    sections[0].classList.add('footer-top');
    sections[sections.length - 1].classList.add('footer-bottom');
  }

  // Restructure footer-top: label columns and inject brand logo
  const footerTop = footer.querySelector('.footer-top');
  if (footerTop) {
    // EDS creates rows as direct children: div > div (row > cell)
    // or a single .default-content-wrapper with all content flat
    const wrapper = footerTop.querySelector('.default-content-wrapper');
    const rows = wrapper
      ? null
      : [...footerTop.querySelectorAll(':scope > div > div')];

    if (wrapper) {
      // Flat structure: group content into columns
      const children = [...wrapper.children];
      const columns = [];

      const col1 = document.createElement('div');
      col1.className = 'footer-col';
      const isBrand = (el) => el.tagName === 'P' && el.querySelector('a, img');
      const brandP = children.find(isBrand);
      const taglineP = children.find(
        (el) => el.tagName === 'P' && !isBrand(el) && el.textContent.trim().length > 0,
      );
      if (brandP) col1.append(brandP);
      if (taglineP) col1.append(taglineP);
      columns.push(col1);

      const remaining = children.filter((el) => el !== brandP && el !== taglineP);
      let currentCol = null;
      remaining.forEach((el) => {
        if (el.tagName === 'H4') {
          if (currentCol) columns.push(currentCol);
          currentCol = document.createElement('div');
          currentCol.className = 'footer-col';
          currentCol.append(el);
        } else if (currentCol) {
          currentCol.append(el);
        }
      });
      if (currentCol) columns.push(currentCol);

      wrapper.remove();
      columns.forEach((col) => footerTop.append(col));
    } else if (rows && rows.length > 0) {
      // Row/cell structure: each row's inner div is a column
      rows.forEach((cell, i) => {
        cell.classList.add('footer-col');
        if (i === 0) cell.classList.add('footer-col-brand');
      });
      // Flatten: move cells directly into footer-top, remove row wrappers
      const rowWrappers = [...footerTop.querySelectorAll(':scope > div')];
      rowWrappers.forEach((row) => {
        const cell = row.querySelector('.footer-col');
        if (cell) {
          footerTop.append(cell);
          row.remove();
        }
      });
    }
  }

  // Restructure brand column: add logo icon + strip button classes
  const brandCol = footer.querySelector('.footer-col-brand') || footer.querySelector('.footer-col:first-child');
  if (brandCol) {
    // Brand is a link when authored as one, otherwise the paragraph holding the logo
    const brandLink = brandCol.querySelector('p a')
      || [...brandCol.querySelectorAll('p')].find((p) => p.querySelector('img'));
    if (brandLink) {
      buildBrand(brandLink);
      const btnWrapper = brandLink.closest('.button-wrapper');
      if (btnWrapper) btnWrapper.className = '';
      const btnContainer = brandLink.closest('.button-container');
      if (btnContainer) btnContainer.className = '';
    }
  }

  block.append(footer);
}
