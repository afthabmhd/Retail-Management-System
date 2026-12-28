import React from 'react'
import { useCount } from '../../utils/motion'

// A tile's headline number. It counts to a new value; screen readers get the final one.
export default function Figure({ value, format }){
  const shown = useCount(value)
  return (
    <span className="figure-hero">
      <span aria-hidden="true">{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  )
}
