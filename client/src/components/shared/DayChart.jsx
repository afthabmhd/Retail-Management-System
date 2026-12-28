import React, { useId, useState } from 'react'
import { ResponsiveContainer, BarChart, Bar, Cell, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import EmptyState from './EmptyState'
import { axisNumber, longDay, money, shortDay } from '../../utils/format'
import { reducedMotion } from '../../utils/motion'

function Tip({ active, payload }){
  if (!active || !payload || !payload.length) return null
  const { date, revenue, count } = payload[0].payload
  return (
    <div className="tip">
      <span>{longDay(date)}</span>
      <strong>{money(revenue)}</strong>
      <span>{count} {count === 1 ? 'sale' : 'sales'}</span>
    </div>
  )
}

// Revenue per day. Days are hatched; the best day, or the one under the pointer, is solid.
export default function DayChart({ data = [] }){
  const id = useId().replace(/:/g, '')
  const [hovered, setHovered] = useState(null)
  const best = data.reduce((top, d, i) => d.revenue > (data[top]?.revenue ?? 0) ? i : top, -1)
  if (best === -1) return <EmptyState icon="bx-bar-chart-alt-2" title="No sales in this period" />
  const solid = hovered ?? best

  return (
    <div className="chart" role="img" aria-label={`Daily revenue, ${longDay(data[0].date)} to ${longDay(data[data.length - 1].date)}. Best day: ${longDay(data[best].date)}, ${money(data[best].revenue)}`}>
      <ResponsiveContainer>
        <BarChart
          data={data}
          margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
          onMouseMove={s => setHovered(s && s.isTooltipActive ? s.activeTooltipIndex : null)}
          onMouseLeave={() => setHovered(null)}
        >
          <defs>
            <pattern id={`hatch${id}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="2" height="6" fill="var(--hatch)" />
            </pattern>
          </defs>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="date" tickFormatter={shortDay} tickLine={false} axisLine={false} minTickGap={28} tickMargin={10} />
          <YAxis tickFormatter={axisNumber} tickLine={false} axisLine={false} width={56} />
          <Tooltip content={<Tip />} cursor={false} />
          <Bar dataKey="revenue" maxBarSize={34} radius={[7, 7, 2, 2]} isAnimationActive={!reducedMotion()} animationDuration={450} animationEasing="ease-out">
            {data.map((d, i) => <Cell key={d.date} fill={i === solid ? 'var(--peak)' : `url(#hatch${id})`} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
