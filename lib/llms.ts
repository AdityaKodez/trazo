import type { StickerCategory, StickerMeta } from "trazo/core";
import { STICKER_CATEGORY_COUNTS, STICKER_COUNT, trazoCatalogMeta } from "trazo/meta";

import { paletteOptions } from "@/config/palette";
import { illustrationSkill, installCommands, PACKAGE_MANAGERS, siteConfig } from "@/config/site";

const CATEGORIES: readonly [StickerCategory, string][] = [
  ["winter", "Winter"], ["retro-tech", "Retro Tech"], ["sports", "Sports"], ["music", "Music"],
  ["games", "Games"], ["ocean", "Ocean & sea life"], ["arrows", "Arrows & flow"], ["nature", "Nature & weather"],
  ["hearts", "Hearts & sparks"], ["symbols", "Symbols & marks"], ["cats", "Cats & kitties"],
  ["characters", "Characters"], ["school", "School & desk"], ["food", "Food & snacks"],
];

function groupByCategory(): Map<StickerCategory, StickerMeta[]> {
  const groups = new Map<StickerCategory, StickerMeta[]>(CATEGORIES.map(([c]) => [c, []]));
  for (const s of trazoCatalogMeta) {
    const list = groups.get(s.category);
    if (list) list.push(s);
    else groups.set(s.category, [s]);
  }
  return groups;
}

const installBlock = () => ["```bash", ...PACKAGE_MANAGERS.map((pm) => installCommands[pm]), "```"].join("\n");

export function buildLlmsTxt(): string {
  const pkg = siteConfig.npmPackage;
  const grouped = groupByCategory();
  const categoryLines = CATEGORIES.map(([cat, label]) => {
    const items = grouped.get(cat) ?? [];
    const samples = items.slice(0, 5).map((s) => `\`${s.componentName}\``).join(", ");
    return `- **${label}** (\`${cat}\`, ${STICKER_CATEGORY_COUNTS[cat] ?? items.length}): ${samples}${items.length > 5 ? ", ..." : ""}`;
  }).join("\n");

  return `# ${siteConfig.name}

> ${STICKER_COUNT} hand-drawn, wax-textured crayon SVG stickers baked into clean vector paths. MIT licensed, tree-shakeable components for React, Vue 3/Nuxt, Svelte 5/SvelteKit, and standalone SVG strings via \`${pkg}\` on npm, plus live recoloring, bulk SVG/PNG ZIP export, and an agent illustration skill.

- Site: ${siteConfig.url}
- Library: ${siteConfig.url}/library
- npm: ${siteConfig.npm}
- GitHub: ${siteConfig.github}
- License: MIT (${siteConfig.author.name})

## Install

${installBlock()}

## Quick Start

All framework components accept \`size\` (number | string, default \`48\`), \`color\` (\`"mix"\` for native multi-color crayon layers or any CSS/hex color for a single-color stamp), \`rotate\` (degrees, default \`0\`), \`title\` (accessible \`<title>\` + \`role="img"\`), and standard SVG attributes.

### React (\`trazo-stickers\`)

\`\`\`tsx
import { Dolphin, HeartCat } from "${pkg}";

<Dolphin size={64} />
<HeartCat size={56} color="#ef4444" rotate={-8} />
\`\`\`

### Vue 3 & Nuxt (\`trazo-stickers/vue\`)

\`\`\`vue
<script setup>
import { HeartCat } from "${pkg}/vue";
</script>
<template>
  <HeartCat :size="56" color="#ef4444" :rotate="-8" />
</template>
\`\`\`

### Svelte 5 & SvelteKit (\`trazo-stickers/svelte\`)

\`\`\`svelte
<script lang="ts">
  import { Dolphin, HeartCat } from "${pkg}/svelte";
</script>
<Dolphin size={64} />
<HeartCat size={56} color="#ef4444" rotate={-8} />
\`\`\`

### Standalone SVG (\`trazo-stickers/svg\`)

Works in Astro, Node, plain HTML, or Svelte 4 with zero framework dependencies:

\`\`\`ts
import { dolphinDef, findSticker, toSvgString } from "${pkg}/svg";

const svg = toSvgString(dolphinDef, { size: 64, rotate: -6, title: "Dolphin" });
const stamped = toSvgString(findSticker("heart-cat")!, { size: 48, color: "#1f1e1b" });
\`\`\`

## Agent Skill

Need a sticker that is not in the 100-sticker catalog? Install the Trazo illustration skill so your AI coding agent can draw original wax-crayon SVGs and review them at small sizes (16 px+):

\`\`\`bash
${illustrationSkill.command}
\`\`\`

- Example prompt: ${illustrationSkill.prompt}
- Skill docs: ${siteConfig.url}/library/skill
- Skill source: ${illustrationSkill.source}

## Categories (${STICKER_COUNT} stickers across ${CATEGORIES.length} categories)

${categoryLines}

## Optional

- [Complete ${STICKER_COUNT}-sticker catalog and API reference](${siteConfig.url}/llms-full.txt): every exact component name, sticker ID, category, default color, tags, and URL in one plain-text file
- [Raw SVG sticker endpoints](${siteConfig.url}/library/heart-cat/sticker.svg): replace \`heart-cat\` with any sticker ID to fetch the standalone SVG file directly
- [Sitemap](${siteConfig.url}/sitemap.xml): all static sticker detail pages and library routes
`;
}

export function buildLlmsFullTxt(): string {
  const pkg = siteConfig.npmPackage;
  const grouped = groupByCategory();
  const swatches = paletteOptions
    .map((o) =>
      o.kind === "mix"
        ? `- **${o.label}** (\`color="mix"\` / omit prop): Native multi-color wax-crayon artwork`
        : `- **${o.label}** (\`${o.hex}\`): Single-color stamp override`,
    )
    .join("\n");

  const tables = CATEGORIES.map(([cat, label]) => {
    const items = grouped.get(cat) ?? [];
    const rows = items.map(
      (s) => `| \`${s.componentName}\` | \`${s.id}\` | ${s.name} | \`${s.mixColor}\` | ${s.tags.join(", ")} | ${siteConfig.url}/library/${s.id} |`,
    );
    return [`### ${label} (\`${cat}\` - ${items.length})`, "", "| Component | ID | Name | Default Color | Tags | URL |", "| --- | --- | --- | --- | --- | --- |", ...rows].join("\n");
  }).join("\n\n");

  return `# ${siteConfig.name} - Full Catalog & API Reference

> ${siteConfig.description}

- Site: ${siteConfig.url}
- Library: ${siteConfig.url}/library
- Agent Skill: ${siteConfig.url}/library/skill
- Concise index: ${siteConfig.url}/llms.txt
- npm package: ${pkg} (${siteConfig.npm})
- Repository: ${siteConfig.github}
- License: MIT (${siteConfig.author.name})
- Total stickers: ${STICKER_COUNT}

## Installation

${installBlock()}

## Package Entry Points

- \`${pkg}\`: Tree-shakeable React 18/19 components (PascalCase exports, e.g. \`Dolphin\`, \`HeartCat\`)
- \`${pkg}/vue\`: Native Vue 3 and Nuxt components (same PascalCase exports)
- \`${pkg}/svelte\`: Native Svelte 5 and SvelteKit components with SSR & hydration support (same PascalCase exports + \`SvelteStickerProps\` type)
- \`${pkg}/svg\`: Framework-free SVG string helpers (\`toSvgString\`, \`findSticker\`, \`trazoCatalog\`, and per-sticker \`*Def\` exports like \`dolphinDef\`)
- \`${pkg}/meta\`: Lightweight metadata-only catalog (\`trazoCatalogMeta\`, \`STICKER_COUNT\`, \`STICKER_CATEGORY_COUNTS\`, \`findStickerMeta\`) without SVG path payloads

## Component Props (React, Vue, Svelte)

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| \`size\` | \`number | string\` | \`48\` | Width and height of the \`<svg>\` element |
| \`color\` | \`string\` | \`"mix"\` | Omit or pass \`"mix"\` for multi-color crayon layers; pass any hex/CSS color (e.g. \`"#ef4444"\` or \`"currentColor"\`) for a single-color stamp |
| \`rotate\` | \`number\` | \`0\` | Rotation angle in degrees around the sticker center |
| \`title\` | \`string\` | \`undefined\` | Renders \`<title>\` and \`role="img"\` for accessibility (decorative \`aria-hidden="true"\` when omitted) |
| \`...props\` | SVG attributes | - | Standard SVG attributes (\`className\` / \`class\`, \`style\`, event handlers, etc.) |

## Usage Examples

### React

\`\`\`tsx
import { Dolphin, HeartCat, CurlyArrow } from "${pkg}";

export function Example() {
  return (
    <>
      <Dolphin size={64} />
      <HeartCat size={56} color="#ef4444" rotate={-8} />
      <CurlyArrow size={48} color="currentColor" title="Curly arrow" />
    </>
  );
}
\`\`\`

### Vue 3 & Nuxt

\`\`\`vue
<script setup>
import { HeartCat } from "${pkg}/vue";
</script>

<template>
  <HeartCat :size="56" color="#ef4444" :rotate="-8" title="Heart cat" />
</template>
\`\`\`

### Svelte 5 & SvelteKit

\`\`\`svelte
<script lang="ts">
  import { Dolphin, HeartCat } from "${pkg}/svelte";
</script>

<Dolphin size={64} />
<HeartCat size={56} color="#ef4444" rotate={-8} title="Heart cat" />
\`\`\`

### Standalone SVG (Astro, Node, plain HTML)

\`\`\`ts
import { dolphinDef, findSticker, toSvgString } from "${pkg}/svg";

const svg = toSvgString(dolphinDef, { size: 64, rotate: -6, title: "Dolphin" });
const sticker = findSticker("heart-cat");
if (sticker) {
  const stamped = toSvgString(sticker, { size: 48, color: "#1f1e1b" });
}
\`\`\`

## Built-in Recoloring Swatches

The Trazo web app supports live recoloring across the full canvas, individual SVG/PNG downloads, and bulk ZIP packs (all stickers, per category, or current search selection):

${swatches}

## Agent Illustration Skill

Install the Trazo illustration skill to generate new crayon-and-gouache SVG stickers matching the catalog style and visually review them at 16 px and larger sizes:

\`\`\`bash
${illustrationSkill.command}
\`\`\`

- Skill name: \`${illustrationSkill.name}\`
- Example prompt: ${illustrationSkill.prompt}
- Docs: ${siteConfig.url}/library/skill
- Source: ${illustrationSkill.source}

## Complete Sticker Catalog (${STICKER_COUNT} stickers)

Every export below is valid in \`trazo-stickers\`, \`trazo-stickers/vue\`, and \`trazo-stickers/svelte\`. For \`trazo-stickers/svg\`, use \`findSticker("<id>")\` or import \`<camelCaseComponentName>Def\` (for example \`HeartCat\` -> \`heartCatDef\`).

${tables}
`;
}
