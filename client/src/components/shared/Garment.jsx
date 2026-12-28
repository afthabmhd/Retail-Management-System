import React from 'react'

const PATHS = {
  jacket: 'M8.5 3 4 6v15h16V6l-4.5-3M8.5 3 12 11l3.5-8M12 11v10M6.5 16H9M15 16h2.5',
  shirt: 'M8 3.5 3.5 6.5l1.8 4.2 2.2-1V20.5h9V9.7l2.2 1 1.8-4.2L16 3.5M8 3.5l4 4 4-4M12 7.5v13',
  tie: 'M9.8 3h4.4l.8 3-1.5 2.5 2.3 8.5-3.8 4-3.8-4 2.3-8.5L9 6zM10.5 8.5h3',
  trousers: 'M7 3h10l1.7 18h-4.6L12 9.5 9.9 21H5.3zM6.7 6.5h10.6',
  shoe: 'M3 8v9.5h18v-2.2c0-1.8-1.7-2.4-3.7-2.9L12.5 8 9.7 9.8C7.5 10.5 5 9.7 3 8zM3 14.8h18',
  belt: 'M5 9.5H2.5v5H5M10 9.5h9.5a2.5 2.5 0 0 1 0 5H10M5 7.5h5v9H5zM7.5 12H11M14.5 12h.01M17.5 12h.01',
  vest: 'M8 3 5.5 4v5.5l1 2.5V19l5.5 2 5.5-2v-7l1-2.5V4L16 3M8 3l4 8.5L16 3M12 11.5V21',
  hanger: 'M12 9V7.5a2.2 2.2 0 1 0-2.2-2.2M12 9l8.7 6.2A1.5 1.5 0 0 1 19.8 18H4.2a1.5 1.5 0 0 1-.9-2.8z',
}

// Picks an icon from a SKU, category or item name; anything unknown gets a hanger
function kindOf(text){
  const t = text.toLowerCase()
  if (/suit|blazer|coat|jacket|tux/.test(t)) return 'jacket'
  if (/shirt/.test(t)) return 'shirt'
  if (/vest|waistcoat/.test(t)) return 'vest'
  if (/pant|trouser/.test(t)) return 'trousers'
  if (/shoe|boot|loafer/.test(t)) return 'shoe'
  if (/belt/.test(t)) return 'belt'
  if (/\btie/.test(t)) return 'tie'
  return 'hanger'
}

// A round icon for a product, picked from its SKU and name
export default function Garment({ of }){
  return (
    <span className="garment">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={PATHS[kindOf(of)]} />
      </svg>
    </span>
  )
}
