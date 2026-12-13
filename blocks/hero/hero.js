/**
 * Groups the author byline (avatar paragraph + following name/date paragraphs)
 * into a .hero-author row so it can be laid out without sibling selectors.
 * @param {Element} contentDiv The hero content column
 */
function decorateAuthor(contentDiv) {
  const avatar = [...contentDiv.querySelectorAll(':scope > p')]
    .find((p) => p.querySelector('img') && !p.textContent.trim() && !p.querySelector('a'));
  if (!avatar) return;

  const author = document.createElement('div');
  author.className = 'hero-author';
  const meta = document.createElement('div');
  meta.className = 'hero-author-meta';

  let next = avatar.nextElementSibling;
  while (next && next.tagName === 'P') {
    const current = next;
    next = next.nextElementSibling;
    meta.append(current);
  }

  avatar.classList.add('hero-author-avatar');
  avatar.replaceWith(author);
  author.append(avatar);
  if (meta.children.length) author.append(meta);
}

export default function decorate(block) {
  const rows = [...block.children];

  if (rows.length >= 2) {
    const imageRow = rows[0];
    const contentRow = rows[1];
    const contentCell = contentRow.querySelector(':scope > div') || contentRow;

    // Preserve existing <picture> with its <source> elements; fall back to wrapping bare <img>
    const picture = imageRow.querySelector('picture');
    if (picture) {
      block.replaceChildren(picture, contentCell);
    } else {
      const img = imageRow.querySelector('img');
      if (img) {
        const pic = document.createElement('picture');
        pic.append(img);
        block.replaceChildren(pic, contentCell);
      } else {
        block.replaceChildren(contentCell);
      }
    }
  }

  // Tag pills: eyebrow p and em-wrapped tags
  const contentDiv = block.querySelector(':scope > div');
  if (contentDiv) {
    contentDiv.classList.add('hero-content');
    const firstP = contentDiv.querySelector(':scope > p:first-child');
    if (firstP && !firstP.querySelector('a, img')) firstP.classList.add('tag-pill');
    contentDiv.querySelectorAll('em').forEach((em) => {
      if (!em.querySelector('a')) em.classList.add('tag-pill');
    });

    // Lead paragraph: plain text paragraph directly after the heading
    const lead = contentDiv.querySelector(':scope > h1 + p');
    if (lead && !lead.querySelector('img, a, strong')) lead.classList.add('hero-lead');

    decorateAuthor(contentDiv);
  }
}
