import React from 'react'

export default function SearchInput({ value, onChange, placeholder, large = false, autoFocus = false }){
  return (
    <div className={`search ${large ? 'search-lg' : ''}`}>
      <i className="bx bx-search" aria-hidden="true"></i>
      <input
        type="text"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={e => onChange(e.target.value)}
        autoFocus={autoFocus}
      />
      {large && value && (
        <button type="button" className="btn btn-ghost btn-icon" onClick={() => onChange('')} aria-label="Clear search">
          <i className="bx bx-x" aria-hidden="true"></i>
        </button>
      )}
    </div>
  )
}
