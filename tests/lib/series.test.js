import { getSeries } from '@/lib/series'

const s = (part) => ({ slug: 'jagillm', name: 'Building JagiLLM', part })

describe('getSeries', () => {
	const posts = [
		{ slug: 'c', title: 'C', series: s(3) },
		{ slug: 'a', title: 'A', series: s(1) },
		{ slug: 'b', title: 'B', series: s(2) },
		{ slug: 'other', title: 'Other' }
	]

	it('is null for a post outside any series', () => {
		expect(getSeries(posts, 'other')).toBeNull()
		expect(getSeries(posts, 'missing')).toBeNull()
	})

	it('orders parts by part number and links prev/next', () => {
		const series = getSeries(posts, 'b')
		expect(series.name).toBe('Building JagiLLM')
		expect(series.parts.map((p) => p.slug)).toEqual(['a', 'b', 'c'])
		expect(series.index).toBe(1)
		expect(series.prev.slug).toBe('a')
		expect(series.next.slug).toBe('c')
	})

	it('has no prev on the first part and no next on the last', () => {
		expect(getSeries(posts, 'a').prev).toBeNull()
		expect(getSeries(posts, 'c').next).toBeNull()
	})
})

describe('getSeries part titles', () => {
	it('drops the "<series name>, Part N:" prefix in the parts list', () => {
		const series = getSeries([
			{ slug: 'p1', title: 'Building JagiLLM, Part 1: The Plan', series: s(1) },
			{ slug: 'p2', title: 'Something else entirely', series: s(2) }
		], 'p1')
		expect(series.parts.map((p) => p.title)).toEqual(['The Plan', 'Something else entirely'])
	})
})
