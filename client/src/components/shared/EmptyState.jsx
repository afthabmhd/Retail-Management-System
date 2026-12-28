import React from 'react'

export default function EmptyState({ icon = 'bx-search-alt', title, children }){
  return (
    <div className="empty">
      <i className={`bx ${icon}`} aria-hidden="true"></i>
      <strong>{title}</strong>
      {children}
    </div>
  )
}
