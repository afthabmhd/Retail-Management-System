import React from 'react'
import { initials } from '../../utils/format'

// A name with its initials in a circle
export default function Person({ name }){
  return <div className="product-cell"><span className="avatar" aria-hidden="true">{initials(name)}</span>{name}</div>
}
