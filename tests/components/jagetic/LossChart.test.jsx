import { fireEvent, render, screen } from '@testing-library/react'
import LossChart from '@/components/jagetic/LossChart'

const data = [[0, 4.08, 4.08], [250, 2.15, 2.18], [500, 1.76, 1.89]]

describe('LossChart', () => {
	it('renders nothing without data', () => {
		const { container } = render(<LossChart data={[]} />)
		expect(container).toBeEmptyDOMElement()
	})

	it('draws train and val lines with a legend, end labels and a numbers table', () => {
		const { container } = render(<LossChart data={data} baseline={4.17} />)
		expect(container.querySelectorAll('path.lc-line')).toHaveLength(2)
		expect(screen.getByRole('img')).toHaveAttribute('aria-label', expect.stringContaining('Train from 4.08 to 1.76'))
		expect(screen.getByText('Train 1.76')).toBeInTheDocument()
		expect(screen.getByText('Val 1.89')).toBeInTheDocument()
		expect(screen.getByText(/random guess \(4.17\)/)).toBeInTheDocument()
		const rows = container.querySelectorAll('tbody tr')
		expect(rows).toHaveLength(3)
		expect(rows[2]).toHaveTextContent('5001.7601.890')
	})

	it('shows a tooltip with the gap on hover', () => {
		const { container } = render(<LossChart data={data} />)
		const svg = container.querySelector('svg')
		svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 600, height: 320 })
		fireEvent.mouseMove(svg, { clientX: 590 })
		const tip = container.querySelector('.loss-chart-tip')
		expect(tip).toHaveTextContent('Step 500')
		expect(tip).toHaveTextContent('Gap +0.130')
		fireEvent.mouseLeave(svg)
		expect(container.querySelector('.loss-chart-tip')).toBeNull()
	})

	it('compares several runs, one line each, at most three', () => {
		const series = ['a', 'b', 'c', 'd'].map((name, i) => ({ name, points: [[0, 4], [100, 2 + i / 10]] }))
		const { container } = render(<LossChart series={series} />)
		expect(container.querySelectorAll('path.lc-line')).toHaveLength(3)
		expect(container.querySelectorAll('thead th')).toHaveLength(4)
	})
})
