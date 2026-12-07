// Post series: posts that share `series.slug` in their frontmatter, ordered by `series.part`.
//
//   series: { slug: 'building-jagillm', name: 'Building JagiLLM', part: 2 }
//
// Drafts (inPreparation) are expected to be filtered out by the caller, so a part that is
// still being written simply doesn't show up yet.

export function getSeries (posts, slug) {
	const current = posts.find((p) => p.slug === slug)
	const key = current && current.series && current.series.slug
	if (!key) return null

	const name = current.series.name || key
	// "Building JagiLLM, Part 2: A Character-Level GPT" -> "A Character-Level GPT" inside the series list.
	const prefix = new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*[,:–-]\\s*Part\\s+\\d+\\s*[:–-]\\s*`, 'i')
	const parts = posts
		.filter((p) => p.series && p.series.slug === key)
		.map((p) => ({ slug: p.slug, title: (p.title || p.slug).replace(prefix, '') || p.title, part: Number(p.series.part) || 0 }))
		.sort((a, b) => a.part - b.part || a.slug.localeCompare(b.slug))

	const index = parts.findIndex((p) => p.slug === slug)
	return {
		slug: key,
		name,
		parts,
		index,
		prev: parts[index - 1] || null,
		next: parts[index + 1] || null
	}
}
