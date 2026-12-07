// @vitest-environment node
// nextPost edge cases with a fake posts/blog (fs mocked), so they don't depend on
// the real content.
import fs from 'fs'

vi.mock('@/components/custom/MdxComponents', () => ({ default: {} }))
vi.mock('next-mdx-remote/serialize', () => ({ serialize: vi.fn(async () => ({ compiledSource: '' })) }))

const { getStaticProps } = await import('../../pages/post/[slug].js')

function useFakeBlog (posts) {
	const byFile = Object.fromEntries(posts.map((p) => [`${p.slug}.mdx`, p]))
	vi.spyOn(fs, 'readdirSync').mockReturnValue([...Object.keys(byFile), 'ignored-devto.md'])
	vi.spyOn(fs, 'readFileSync').mockImplementation((file) => {
		const name = String(file).split(/[\\/]/).pop()
		const p = byFile[name]
		if (!p) throw new Error(`ENOENT ${file}`)
		const lines = [`title: "${p.title || p.slug}"`]
		if (p.publishedAt) lines.push(`publishedAt: "${p.publishedAt}"`)
		if (p.inPreparation) lines.push('inPreparation: true')
		return `---\n${lines.join('\n')}\n---\nbody ${p.slug}`
	})
}

afterEach(() => vi.restoreAllMocks())

describe('nextPost edge cases', () => {
	it('is null when the post is the only published one', async () => {
		useFakeBlog([{ slug: 'only', publishedAt: '2024-01-01' }])
		const { props } = await getStaticProps({ params: { slug: 'only' } })
		expect(props.nextPost).toBeNull()
	})

	it('is null when the only other posts are drafts', async () => {
		useFakeBlog([
			{ slug: 'live', publishedAt: '2024-01-01' },
			{ slug: 'draft', publishedAt: '2025-01-01', inPreparation: true }
		])
		const { props } = await getStaticProps({ params: { slug: 'live' } })
		expect(props.nextPost).toBeNull()
	})

	it('treats posts without publishedAt as oldest', async () => {
		useFakeBlog([
			{ slug: 'undated' },
			{ slug: 'new', publishedAt: '2024-01-01' },
			{ slug: 'old', publishedAt: '2020-01-01' }
		])
		expect((await getStaticProps({ params: { slug: 'new' } })).props.nextPost.slug).toBe('old')
		expect((await getStaticProps({ params: { slug: 'old' } })).props.nextPost.slug).toBe('undated')
		expect((await getStaticProps({ params: { slug: 'undated' } })).props.nextPost.slug).toBe('new')
	})

	it('fills defaults for missing excerpt/tags/featuredImage', async () => {
		useFakeBlog([
			{ slug: 'a', publishedAt: '2024-01-01' },
			{ slug: 'b', publishedAt: '2023-01-01' }
		])
		const { props } = await getStaticProps({ params: { slug: 'a' } })
		expect(props.nextPost).toEqual({ slug: 'b', title: 'b', excerpt: '', tags: [], featuredImage: '' })
	})

	it('a draft with the newest date still links to a published post, not itself', async () => {
		useFakeBlog([
			{ slug: 'draft', publishedAt: '2030-01-01', inPreparation: true },
			{ slug: 'live', publishedAt: '2024-01-01' }
		])
		const { props } = await getStaticProps({ params: { slug: 'draft' } })
		expect(props.nextPost.slug).toBe('live')
	})
})

describe('nextPost inside a series', () => {
	function useFakeSeries (posts) {
		const byFile = Object.fromEntries(posts.map((p) => [`${p.slug}.mdx`, p]))
		vi.spyOn(fs, 'readdirSync').mockReturnValue(Object.keys(byFile))
		vi.spyOn(fs, 'readFileSync').mockImplementation((file) => {
			const p = byFile[String(file).split(/[\\/]/).pop()]
			if (!p) throw new Error(`ENOENT ${file}`)
			const lines = [`title: "${p.slug}"`, `publishedAt: "${p.publishedAt}"`]
			if (p.part) lines.push(`series: { slug: "s", name: "S", part: ${p.part} }`)
			return `---\n${lines.join('\n')}\n---\nbody`
		})
	}

	it('points to the next part, not the next post by date', async () => {
		useFakeSeries([
			{ slug: 'part-1', publishedAt: '2026-01-01', part: 1 },
			{ slug: 'part-2', publishedAt: '2026-01-08', part: 2 },
			{ slug: 'unrelated', publishedAt: '2025-12-01' }
		])
		const { props } = await getStaticProps({ params: { slug: 'part-1' } })
		expect(props.nextPost.slug).toBe('part-2')
		expect(props.series.parts.map((p) => p.slug)).toEqual(['part-1', 'part-2'])
		expect(props.series.index).toBe(0)
	})

	it('has series null for a post outside a series', async () => {
		useFakeSeries([
			{ slug: 'part-1', publishedAt: '2026-01-01', part: 1 },
			{ slug: 'unrelated', publishedAt: '2025-12-01' }
		])
		const { props } = await getStaticProps({ params: { slug: 'unrelated' } })
		expect(props.series).toBeNull()
	})
})
