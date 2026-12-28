import React, { useEffect, useRef } from 'react'

// Shows one of several views that sit side by side. A new view comes in from the side of the
// tab that was chosen. `order` lists the ids as they appear in the tabs.
export default function Slide({ id, order, children }){
  const index = order.indexOf(id)
  const last = useRef(index)
  const direction = last.current < 0 ? 0 : Math.sign(index - last.current)
  useEffect(() => { last.current = index }, [index])
  return <div key={id} className="slide" style={{ '--from': `${direction * 28}px` }}>{children}</div>
}
