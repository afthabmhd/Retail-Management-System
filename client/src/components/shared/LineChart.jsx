import React from 'react'
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts'
import { longDay, shortDay } from '../../utils/format'
import { reducedMotion } from '../../utils/motion'

function Tip({ active, payload }){
  if (!active || !payload || !payload.length) return null
  const { date, count } = payload[0].payload
  return (
    <div className="tip">
      <span>{longDay(date)}</span>
      <strong>{count} {count === 1 ? 'sale' : 'sales'}</strong>
    </div>
  )
}

// Small line of sales per day, for use inside a tile
export default function LineChart({ data = [] }){
  if (data.length < 2) return null
  return (
    <div className="chart-sm chart" role="img" aria-label="Number of sales per day">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 10, bottom: 0, left: 10 }}>
          <XAxis dataKey="date" tickFormatter={shortDay} tickLine={false} axisLine={false} minTickGap={30} tickMargin={8} />
          <YAxis hide domain={[0, 'dataMax']} />
          <Tooltip content={<Tip />} cursor={{ stroke: 'var(--text-muted)' }} />
          <Area type="monotone" dataKey="count" stroke="var(--series-1)" strokeWidth={2} fill="var(--series-1)" fillOpacity={0.1} dot={false} activeDot={{ r: 5, fill: 'var(--series-1)', stroke: 'var(--surface)', strokeWidth: 2 }} isAnimationActive={!reducedMotion()} animationDuration={600} animationEasing="ease-out" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
