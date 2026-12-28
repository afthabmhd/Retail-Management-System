import React from 'react'
import EmptyState from './EmptyState'
import Garment from './Garment'
import { money } from '../../utils/format'

// Each row's share of the total, with a garment icon. data: [{ name, value }]
export default function BarChart({ data = [], total = 0, limit = 6 }){
  if (data.length === 0 || total <= 0) return <EmptyState icon="bx-bar-chart-alt-2" title="No sales in this period" />
  const rows = data.length > limit
    ? [...data.slice(0, limit - 1), { name: 'Everything else', value: data.slice(limit - 1).reduce((sum, r) => sum + r.value, 0) }]
    : data

  return (
    <ul className="shares">
      {rows.map(row => {
        const share = (row.value / total) * 100
        return (
          <li key={row.name} title={`${row.name}: ${money(row.value)}`}>
            <Garment of={row.name} />
            <div>
              <div className="share-line"><span>{row.name}</span><span>{share < 1 ? '<1' : Math.round(share)}%</span></div>
              <span className="bar-track" aria-hidden="true"><span className="bar-fill" style={{ width: `${Math.max(0, share)}%` }}></span></span>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
