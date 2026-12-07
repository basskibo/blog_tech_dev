import React, { useMemo, useState } from 'react'

// Training curve for ML posts: train vs validation loss over steps, one shared y-axis.
// Usage in MDX:
//   <LossChart data={[[0, 4.08, 4.08], [250, 2.15, 2.18], ...]} baseline={4.17} baselineLabel="random guess" />
// Each row is [step, trainLoss, valLoss]. Colors come from --chart-1 / --chart-2 (themed in site.css).

const W = 600
const H = 320
const PAD = { top: 20, right: 88, bottom: 40, left: 46 }

function niceTicks (min, max, count = 5) {
	const span = max - min
	const raw = span / count
	const mag = 10 ** Math.floor(Math.log10(raw))
	const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count) || mag * 10
	const ticks = []
	for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) ticks.push(+v.toFixed(6))
	return ticks
}

export default function LossChart ({ data = [], baseline = null, baselineLabel = 'random guess', title = 'Loss during training' }) {
	const [hover, setHover] = useState(null)
	const rows = useMemo(() => data.map(([step, train, val]) => ({ step, train, val })), [data])
	if (!rows.length) return null

	const maxStep = rows[rows.length - 1].step
	const values = rows.flatMap((r) => [r.train, r.val]).concat(baseline != null ? [baseline] : [])
	const yMin = Math.floor(Math.min(...values) * 2) / 2
	const yMax = Math.ceil(Math.max(...values) * 2) / 2
	const iw = W - PAD.left - PAD.right
	const ih = H - PAD.top - PAD.bottom
	const x = (s) => PAD.left + (s / maxStep) * iw
	const y = (v) => PAD.top + (1 - (v - yMin) / (yMax - yMin)) * ih
	const path = (key) => rows.map((r, i) => `${i ? 'L' : 'M'}${x(r.step).toFixed(1)},${y(r[key]).toFixed(1)}`).join('')
	const yTicks = niceTicks(yMin, yMax, 5)
	const xTicks = niceTicks(0, maxStep, 6)
	const last = rows[rows.length - 1]
	const active = hover != null ? rows[hover] : null

	// Keep the two end labels from colliding when the lines end close together.
	let trainLabelY = y(last.train)
	let valLabelY = y(last.val)
	if (Math.abs(trainLabelY - valLabelY) < 16) {
		const mid = (trainLabelY + valLabelY) / 2
		trainLabelY = mid + (last.train >= last.val ? -8 : 8)
		valLabelY = mid + (last.val > last.train ? -8 : 8)
	}

	const onMove = (event) => {
		const box = event.currentTarget.getBoundingClientRect()
		const px = ((event.clientX - box.left) / box.width) * W
		let best = 0
		rows.forEach((r, i) => { if (Math.abs(x(r.step) - px) < Math.abs(x(rows[best].step) - px)) best = i })
		setHover(best)
	}

	return (
		<figure className="loss-chart">
			<figcaption className="loss-chart-head">
				<span className="loss-chart-title">{title}</span>
				<span className="loss-chart-legend">
					<span><i className="is-train" /> Train</span>
					<span><i className="is-val" /> Validation</span>
				</span>
			</figcaption>
			<div className="loss-chart-plot">
				<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}: train loss from ${rows[0].train} to ${last.train}, validation loss from ${rows[0].val} to ${last.val} over ${maxStep} steps`}
					onMouseMove={onMove} onMouseLeave={() => setHover(null)} onTouchStart={(e) => e.touches[0] && onMove({ clientX: e.touches[0].clientX, currentTarget: e.currentTarget })}>
					{yTicks.map((t) => (
						<g key={`y${t}`}>
							<line className="lc-grid" x1={PAD.left} x2={PAD.left + iw} y1={y(t)} y2={y(t)} />
							<text className="lc-tick" x={PAD.left - 10} y={y(t) + 4} textAnchor="end">{t.toFixed(1)}</text>
						</g>
					))}
					{xTicks.map((t) => (
						<text key={`x${t}`} className="lc-tick" x={x(t)} y={H - PAD.bottom + 22} textAnchor="middle">{t.toLocaleString('en-US')}</text>
					))}
					<text className="lc-axis" x={PAD.left + iw / 2} y={H - 4} textAnchor="middle">training step</text>
					<text className="lc-axis" transform={`translate(14 ${PAD.top + ih / 2}) rotate(-90)`} textAnchor="middle">loss</text>

					{baseline != null && (
						<g>
							<line className="lc-baseline" x1={PAD.left} x2={PAD.left + iw} y1={y(baseline)} y2={y(baseline)} />
							<text className="lc-tick" x={PAD.left + iw - 4} y={y(baseline) - 6} textAnchor="end">{baselineLabel} ({baseline})</text>
						</g>
					)}

					<path className="lc-line is-train" d={path('train')} />
					<path className="lc-line is-val" d={path('val')} />
					<text className="lc-end" x={x(last.step) + 10} y={trainLabelY + 4}>Train {last.train.toFixed(2)}</text>
					<text className="lc-end" x={x(last.step) + 10} y={valLabelY + 4}>Val {last.val.toFixed(2)}</text>

					{active && (
						<g pointerEvents="none">
							<line className="lc-cross" x1={x(active.step)} x2={x(active.step)} y1={PAD.top} y2={PAD.top + ih} />
							<circle className="lc-dot is-train" cx={x(active.step)} cy={y(active.train)} r="5" />
							<circle className="lc-dot is-val" cx={x(active.step)} cy={y(active.val)} r="5" />
						</g>
					)}
					<rect x={PAD.left} y={PAD.top} width={iw} height={ih} fill="transparent" />
				</svg>
				{active && (
					<div className="loss-chart-tip" style={{ left: `${(x(active.step) / W) * 100}%` }}>
						<b>Step {active.step.toLocaleString('en-US')}</b>
						<span><i className="is-train" /> Train {active.train.toFixed(3)}</span>
						<span><i className="is-val" /> Val {active.val.toFixed(3)}</span>
						<span className="t-gap">Gap {(active.val - active.train >= 0 ? '+' : '')}{(active.val - active.train).toFixed(3)}</span>
					</div>
				)}
			</div>
			<details className="loss-chart-table">
				<summary>Show the numbers</summary>
				<table>
					<thead><tr><th>Step</th><th>Train</th><th>Validation</th><th>Gap</th></tr></thead>
					<tbody>
						{rows.map((r) => (
							<tr key={r.step}><td>{r.step.toLocaleString('en-US')}</td><td>{r.train.toFixed(3)}</td><td>{r.val.toFixed(3)}</td><td>{(r.val - r.train).toFixed(3)}</td></tr>
						))}
					</tbody>
				</table>
			</details>
		</figure>
	)
}
