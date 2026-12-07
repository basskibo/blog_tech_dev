import React from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'

// Box at the top of a post that belongs to a series: which part this is, and every part.
export function SeriesBox ({ series }) {
	if (!series) return null
	const total = series.parts.length
	return (
		<nav className="series-box" aria-label={`Series: ${series.name}`}>
			<p className="series-label">Series · Part {series.index + 1} of {total}</p>
			<p className="series-name">{series.name}</p>
			<ol className="series-parts">
				{series.parts.map((part, i) => (
					<li key={part.slug}>
						{i === series.index
							? <span aria-current="page"><b>{i + 1}.</b> {part.title}</span>
							: <Link href={`/post/${part.slug}`}><b>{i + 1}.</b> {part.title}</Link>}
					</li>
				))}
			</ol>
		</nav>
	)
}

// Previous / next part links at the end of the article.
export function SeriesPager ({ series }) {
	if (!series || (!series.prev && !series.next)) return null
	return (
		<nav className="series-pager" aria-label="Series navigation">
			{series.prev
				? (
					<Link href={`/post/${series.prev.slug}`} className="series-pager-link">
						<small><ArrowLeft aria-hidden="true" /> Part {series.index}</small>
						<span>{series.prev.title}</span>
					</Link>
				)
				: <span />}
			{series.next && (
				<Link href={`/post/${series.next.slug}`} className="series-pager-link is-next">
					<small>Part {series.index + 2} <ArrowRight aria-hidden="true" /></small>
					<span>{series.next.title}</span>
				</Link>
			)}
		</nav>
	)
}
