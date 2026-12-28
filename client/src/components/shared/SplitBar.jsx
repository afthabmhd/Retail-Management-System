import React from 'react'

// One whole split in two, labelled with percentages
export default function SplitBar({ first, second }){
  const total = first.value + second.value
  if (total <= 0) return <p className="muted">Nothing to split yet</p>
  const pct = Math.round((first.value / total) * 100)
  return (
    <>
      <div className="splitbar" role="img" aria-label={`${first.label} ${pct}%, ${second.label} ${100 - pct}%`}>
        {first.value > 0 && <span style={{ flex: first.value }}>{pct >= 12 && `${pct}%`}</span>}
        {second.value > 0 && <span className="second" style={{ flex: second.value }}>{100 - pct >= 12 && `${100 - pct}%`}</span>}
      </div>
      <div className="legend"><span>{first.label}</span><span>{second.label}</span></div>
    </>
  )
}
