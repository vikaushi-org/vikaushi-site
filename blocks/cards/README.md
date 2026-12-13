# cards

Custom **cards** block. Purpose: Grid of cards; each row is one card with an optional image cell and a body cell (tag pill, heading, text, link). The whole card is wrapped in its link.

## Authoring (Document Authoring)

Model: `collection`

Repeating rows — one row per item. Each item: image cell (picture or img in p) + body cell (optional first-paragraph tag pill, h3/h5 heading with link, description, optional author/meta line).

## Supported variations

| Variation | Option class |
| --- | --- |
| Article (image + body grid with hover effects) | `cards-article` |
| Feature (text-only glass cards, for dark sections) | `cards-feature` |
| Light (Covered by the existing block; catalog naming alias only, no CSS: cards-article placed in a secondary section) | `light` |

## Universal Editor fields

N/A (Document Authoring project)
