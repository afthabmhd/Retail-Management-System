import React, { useId } from 'react'

// Labels a single input or select and ties the two together for screen readers
export default function Field({ label, children, className = '' }){
  const id = useId()
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      {React.cloneElement(children, { id })}
    </div>
  )
}
