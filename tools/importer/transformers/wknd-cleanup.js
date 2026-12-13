/* eslint-disable */
/* global WebImporter */

/**
 * Transformer: WKND cleanup.
 * Removes non-authorable site chrome from the WKND source pages.
 * Selectors from captured DOM (migration-work/cleaned.html).
 */
const TransformHook = { beforeTransform: 'beforeTransform', afterTransform: 'afterTransform' };

/**
 * Wrap a button link the way EDS decorates it, based on the source button class:
 * .accent-button -> <strong><em> (accent), .button--ghost -> <em> (secondary),
 * any other button -> <strong> (primary).
 */
function wrapButton(document, sourceLink, a) {
  const cls = sourceLink ? sourceLink.classList : { contains: () => false };
  if (cls.contains('accent-button')) {
    const strong = document.createElement('strong');
    const em = document.createElement('em');
    em.appendChild(a);
    strong.appendChild(em);
    return strong;
  }
  if (cls.contains('button--ghost')) {
    const em = document.createElement('em');
    em.appendChild(a);
    return em;
  }
  const strong = document.createElement('strong');
  strong.appendChild(a);
  return strong;
}

/** Heading id the importer generates from heading text (github-slugger style). */
function slugify(text) {
  return text.trim().toLowerCase()
    .replace(/[^a-z0-9\s_-]/g, '')
    .replace(/\s/g, '-');
}

/**
 * Rewrite same-site links to site-relative EDS paths: drop .html, index -> /.
 * In-page anchors that pointed at a section id now point at that section's heading id.
 */
function rewriteLinks(element, sourceUrl) {
  const source = new URL(sourceUrl);
  const host = source.hostname.replace(/^www\./, '');

  const anchorMap = {};
  const seen = {};
  element.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((h) => {
    const base = slugify(h.textContent);
    const n = seen[base] || 0;
    seen[base] = n + 1;
    const id = n ? `${base}-${n}` : base;
    const anchor = h.getAttribute('data-anchor');
    if (anchor) anchorMap[anchor] = id;
    h.removeAttribute('data-anchor');
  });

  element.querySelectorAll('a[href]').forEach((a) => {
    const href = a.getAttribute('href');
    if (!href || /^(mailto|tel|javascript):/i.test(href)) return;
    if (href.startsWith('#')) {
      const target = anchorMap[href.slice(1)];
      if (target) a.setAttribute('href', `#${target}`);
      return;
    }
    let url;
    try { url = new URL(href, sourceUrl); } catch (e) { return; }
    if (url.hostname.replace(/^www\./, '') !== host) return;
    let path = url.pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
    if (!path) path = '/';
    a.setAttribute('href', `${path}${url.search}${url.hash}`);
  });
}

export default function transform(hookName, element, payload) {
  if (hookName === TransformHook.beforeTransform) {
    // Remove non-authorable site chrome (header nav, footer, skip link)
    // Must run before section splitting so nav/footer elements don't interfere with section selectors
    WebImporter.DOMUtils.remove(element, [
      '.navbar',
      'nav',
      'header',
      '[role="navigation"]',
      '.footer',
      'footer',
      '[role="contentinfo"]',
      '.skip-link',
      '[class*="skip"]',
      'noscript',
      'link',
      'iframe',
    ]);

    // Split .button-group links into separate <p><strong><a> wrappers
    // so EDS decorates each link as a button.
    // The import DOM may merge adjacent <a> tags, so use .button-label spans
    // as the reliable indicator of individual buttons.
    element.querySelectorAll('.button-group').forEach((group) => {
      const { document } = payload;
      const labels = group.querySelectorAll('.button-label');
      // One entry per button: the source <a> (for its class) plus text and href
      const buttons = labels.length > 0
        ? [...labels].map((label) => {
          const link = label.closest('a');
          return { link, text: label.textContent.trim(), href: link ? link.getAttribute('href') || '' : '' };
        })
        : [...group.querySelectorAll('a')].map((link) => ({
          link, text: link.textContent.trim(), href: link.getAttribute('href') || '',
        }));

      buttons.forEach(({ link, text, href }) => {
        const a = document.createElement('a');
        a.href = href;
        a.textContent = text;
        const p = document.createElement('p');
        p.appendChild(wrapButton(document, link, a));
        group.before(p);
      });
      group.remove();
    });

    // Remember which heading each anchored section (<section id="...">) starts with,
    // so in-page links (#planning) can be pointed at the heading id after import.
    element.querySelectorAll('section[id]').forEach((section) => {
      const heading = section.querySelector('h1, h2, h3, h4, h5, h6');
      if (heading) heading.setAttribute('data-anchor', section.id);
    });
  }
  if (hookName === TransformHook.afterTransform) {
    // Resolve all relative image URLs to absolute using the source page URL
    // Runs after block parsing so parser-created images are also resolved
    const sourceUrl = payload.params && payload.params.originalURL;
    if (sourceUrl) {
      element.querySelectorAll('img').forEach((img) => {
        const src = img.getAttribute('src');
        if (src && !src.startsWith('http') && !src.startsWith('data:') && !src.startsWith('blob:')) {
          try {
            img.setAttribute('src', new URL(src, sourceUrl).href);
          } catch (e) {
            // skip malformed URLs
          }
        }
      });
      rewriteLinks(element, sourceUrl);
    }
  }
}
