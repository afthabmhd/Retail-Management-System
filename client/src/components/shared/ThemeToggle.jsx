import React, { useState } from 'react'
import { reveal } from '../../utils/motion'

export default function ThemeToggle(){
  const [theme, setTheme] = useState(() => document.body.classList.contains('dark') ? 'dark' : 'light')

  function toggle(e){
    const next = theme === 'dark' ? 'light' : 'dark'
    reveal(e.currentTarget, () => {
      setTheme(next)
      document.body.classList.toggle('dark', next === 'dark')
    })
    try{ localStorage.setItem('theme', next) }catch(err){ /* storage unavailable */ }
  }

  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
  return (
    <button
      type="button"
      className="btn btn-secondary btn-icon"
      onClick={toggle}
      title={label}
      aria-label={label}
    >
      <i className={theme === 'dark' ? 'bx bx-sun' : 'bx bx-moon'} aria-hidden="true"></i>
    </button>
  )
}
