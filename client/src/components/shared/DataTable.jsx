import React, { useEffect, useRef, useState } from 'react'
import EmptyState from './EmptyState'
import { useListMotion } from '../../utils/motion'

const STEP = 100
const keyOf = row => row.Id ?? row.id ?? row.custId ?? row.purchaseId ?? `${row.SKU}|${row.Location}`

// columns: { key, label, render?, className? }. className applies to the header and its cells.
export default function DataTable({ columns = [], data = [], loading = false, emptyMessage = 'No data found', maxHeight = '600px' }){
  // only when a single row is added or removed, so searching and sorting stay instant
  const bodyRef = useListMotion({ changes: (before, after) => Math.abs(before - after) === 1 })

  // Long tables are drawn a part at a time, as the end comes near
  const [limit, setLimit] = useState(STEP)
  const endRef = useRef(null)
  const more = data.length > limit
  useEffect(() => {
    if (!more) return
    const watch = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setLimit(n => n + STEP) }, { rootMargin: '600px' })
    watch.observe(endRef.current)
    return () => watch.disconnect()
  }, [more, limit])

  if (loading && data.length === 0) return (
    <div className="skeleton" role="status" aria-label="Loading">
      {[0, 1, 2, 3, 4].map(i => <span key={i}></span>)}
    </div>
  )
  if (data.length === 0) return typeof emptyMessage === 'string' ? <EmptyState title={emptyMessage} /> : emptyMessage

  return (
    <div className="table-scroll" style={{ maxHeight }} tabIndex={0}>
      <table>
        <thead>
          <tr>
            {columns.map(col => (
              <th key={col.key} scope="col" className={col.className}>
                {col.label || <span className="sr-only">Actions</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody ref={bodyRef}>
          {(more ? data.slice(0, limit) : data).map(row => (
            <tr key={keyOf(row)}>
              {columns.map(col => (
                <td key={col.key} className={col.className}>{col.render ? col.render(row[col.key], row) : row[col.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {more && <div ref={endRef}></div>}
    </div>
  )
}
