import React from 'react'

// Three rising bars, the same mark as public/favicon.svg
export default function Logo(){
  return (
    <span className="logo" aria-hidden="true">
      <svg viewBox="7 7 18 18" fill="currentColor">
        <rect x="7" y="17" width="4.6" height="8" rx="1.8" />
        <rect x="13.7" y="12" width="4.6" height="13" rx="1.8" />
        <rect x="20.4" y="7" width="4.6" height="18" rx="1.8" />
      </svg>
    </span>
  )
}
