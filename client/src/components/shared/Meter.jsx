import React from 'react'

// A row of blocks filled in proportion to value / max
export default function Meter({ value, max, label, cells = 28 }){
  const on = max > 0 ? Math.min(cells, Math.round((value / max) * cells)) : 0
  return (
    <div className="meter" style={{ '--cells': cells }} role="img" aria-label={label}>
      {Array.from({ length: cells }, (_, i) => <span key={i} style={{ '--i': i * 28 / cells }} className={i < on - 1 ? 'on' : i === on - 1 ? 'edge' : ''}></span>)}
    </div>
  )
}
