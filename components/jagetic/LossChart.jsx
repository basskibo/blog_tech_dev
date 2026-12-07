import React, { useMemo, useState } from 'react'

// Loss curves for ML posts. One shared y-axis (loss), x = training step.
//
// Train vs validation of one run:
//   <LossChart data={[[0, 4.08, 4.08], [250, 2.15, 2.18], ...]} baseline={4.17} />
//   each row is [step, trainLoss, valLoss]
//
// Several runs compared (up to 3 lines):
//   <LossChart title="Validation loss" series={[{ name: 'dropout 0.1', points: [[0, 4.08], ...] }, ...]} />
//
// Colors come from --chart-1..3 (themed and CVD-checked in site.css).

const W = 600
const H = 320
const PAD = { top: 20, right: 110, bottom: 40, left: 46 }

function niceTicks (min, max, count = 5) {
	const span = max - min
	const raw = span / count
	const mag = 10 ** Math.floor(Math.log10(raw))
	const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count) || mag * 10
	const ticks = []
	for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) ticks.push(+v.toFixed(6))
	return ticks
}

// Push end labels apart so they never overlap (min 16px between centers).
function spreadLabels (items, minGap = 16) {
	const sorted = [...items].sort((a, b) => a.y - b.y)
	for (let i = 1; i < sorted.length; i++) {
		if (sorted[i].y - sorted[i - 1].y < minGap) sorted[i].y = sorted[i - 1].y + minGap
	}
	return items
}

export default function LossChart ({ data = null, series = null, baseline = null, baselineLabel = 'random guess', title = 'Loss during training', yLabel = 'loss' }) {
	const [hover, setHover] = useState(null)
	const lines = useMemo(() => {
		if (series) return series.slice(0, 3).map((s) => ({ name: s.name, points: s.points }))
		if (!data) return []
		return [
			{ name: 'Train', points: data.map(([step, train]) => [step, train]) },
			{ name: 'Val', points: data.map(([step, , val]) => [step, val]) }
		]
	}, [data, series])
	if (!lines.length || !lines[0].points.length) return null

	const steps = [...new Set(lines.flatMap((l) => l.points.map((p) => p[0])))].sort((a, b) => a - b)
	const maxStep = steps[steps.length - 1]
	const values = lines.flatMap((l) => l.points.map((p) => p[1])).concat(baseline != null ? [baseline] : [])
	const yMin = Math.floor(Math.min(...values) * 2) / 2
	const yMax = Math.ceil(Math.max(...values) * 2) / 2
	const iw = W - PAD.left - PAD.right
	const ih = H - PAD.top - PAD.bottom
	const x = (s) => PAD.left + (s / maxStep) * iw
	const y = (v) => PAD.top + (1 - (v - yMin) / (yMax - yMin)) * ih
	const path = (pts) => pts.map(([s, v], i) => `${i ? 'L' : 'M'}${x(s).toFixed(1)},${y(v).toFixed(1)}`).join('')
	const valueAt = (line, step) => { const p = line.points.find((q) => q[0] === step); return p ? p[1] : null }
	const yTicks = niceTicks(yMin, yMax, 5)
	const xTicks = niceTicks(0, maxStep, 5)
	const activeStep = hover != null ? steps[hover] : null
	const ends = spreadLabels(lines.map((l, i) => {
		const lastPoint = l.points[l.points.length - 1]
		return { i, value: lastPoint[1], step: lastPoint[0], y: y(lastPoint[1]) }
	}))

	const onMove = (event) => {
		const box = event.currentTarget.getBoundingClientRect()
		const px = ((event.clientX - box.left) / box.width) * W
		let best = 0
		steps.forEach((s, i) => { if (Math.abs(x(s) - px) < Math.abs(x(steps[best]) - px)) best = i })
		setHover(best)
	}

	const summary = lines.map((l) => `${l.name} from ${l.points[0][1]} to ${l.points[l.points.length - 1][1]}`).join(', ')
	const twoLineGap = !series && activeStep != null ? valueAt(lines[1], activeStep) - valueAt(lines[0], activeStep) : null

	return (
		<figure className="loss-chart">
			<figcaption className="loss-chart-head">
				<span className="loss-chart-title">{title}</span>
				<span className="loss-chart-legend">
					{lines.map((l, i) => <span key={l.name}><i className={`c${i + 1}`} /> {l.name}</span>)}
				</span>
			</figcaption>
			<div className="loss-chart-plot">
				<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title} over ${maxStep} steps: ${summary}`}
					onMouseMove={onMove} onMouseLeave={() => setHover(null)}
					onTouchStart={(e) => e.touches[0] && onMove({ clientX: e.touches[0].clientX, currentTarget: e.currentTarget })}>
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
					<text className="lc-axis" transform={`translate(14 ${PAD.top + ih / 2}) rotate(-90)`} textAnchor="middle">{yLabel}</text>

					{baseline != null && (
						<g>
							<line className="lc-baseline" x1={PAD.left} x2={PAD.left + iw} y1={y(baseline)} y2={y(baseline)} />
							<text className="lc-tick" x={PAD.left + iw - 4} y={y(baseline) - 6} textAnchor="end">{baselineLabel} ({baseline})</text>
						</g>
					)}

					{lines.map((l, i) => <path key={l.name} className={`lc-line c${i + 1}`} d={path(l.points)} />)}
					{ends.map((e) => (
						<text key={e.i} className="lc-end" x={x(e.step) + 10} y={e.y + 4}>{lines[e.i].name} {e.value.toFixed(2)}</text>
					))}

					{activeStep != null && (
						<g pointerEvents="none">
							<line className="lc-cross" x1={x(activeStep)} x2={x(activeStep)} y1={PAD.top} y2={PAD.top + ih} />
							{lines.map((l, i) => {
								const v = valueAt(l, activeStep)
								return v == null ? null : <circle key={l.name} className={`lc-dot c${i + 1}`} cx={x(activeStep)} cy={y(v)} r="5" />
							})}
						</g>
					)}
					<rect x={PAD.left} y={PAD.top} width={iw} height={ih} fill="transparent" />
				</svg>
				{activeStep != null && (
					<div className="loss-chart-tip" style={{ left: `${Math.min(80, Math.max(20, (x(activeStep) / W) * 100))}%` }}>
						<b>Step {activeStep.toLocaleString('en-US')}</b>
						{lines.map((l, i) => {
							const v = valueAt(l, activeStep)
							return v == null ? null : <span key={l.name}><i className={`c${i + 1}`} /> {l.name} {v.toFixed(3)}</span>
						})}
						{twoLineGap != null && <span className="t-gap">Gap {twoLineGap >= 0 ? '+' : ''}{twoLineGap.toFixed(3)}</span>}
					</div>
				)}
			</div>
			<details className="loss-chart-table">
				<summary>Show the numbers</summary>
				<table>
					<thead><tr><th>Step</th>{lines.map((l) => <th key={l.name}>{l.name}</th>)}</tr></thead>
					<tbody>
						{steps.map((s) => (
							<tr key={s}>
								<td>{s.toLocaleString('en-US')}</td>
								{lines.map((l) => { const v = valueAt(l, s); return <td key={l.name}>{v == null ? '' : v.toFixed(3)}</td> })}
							</tr>
						))}
					</tbody>
				</table>
			</details>
		</figure>
	)
}
