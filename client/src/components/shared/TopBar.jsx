import React, { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import ThemeToggle from './ThemeToggle'
import AccountModal from './AccountModal'
import Logo from './Logo'
import { APP_NAME } from '../../config'
import { useAuth } from '../../auth'
import { initials } from '../../utils/format'
import { expand, usePill } from '../../utils/motion'

// Shared header. switchTo is the link between the dashboard and the point of sale.
export default function TopBar({ nav = [], switchTo }){
  const { user, logout } = useAuth()
  const [showAccount, setShowAccount] = useState(false)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const navRef = usePill(pathname)
  const tabBarRef = usePill(pathname)
  const page = nav.length ? nav.find(item => pathname.endsWith(`/${item.to}`))?.label : 'Point of sale'

  useEffect(() => { document.title = page ? `${page} - ${APP_NAME}` : APP_NAME }, [page])

  // Plain clicks grow the other side of the app out of the button. Ctrl-click still opens a tab.
  function openOther(e){
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return
    e.preventDefault()
    expand(e.currentTarget, () => navigate(switchTo.to), () => document.querySelector('.shell'))
  }

  return (
    <>
      <header className="topbar">
        <div className="brand">
          <Logo />
          <span>{APP_NAME}</span>
        </div>
        {nav.length > 0 ? (
          <nav ref={navRef} className="nav pill-track" aria-label="Main">
            {nav.map(item => (
              <NavLink key={item.to} to={item.to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <i className={`bx ${item.icon}`} aria-hidden="true"></i>
                {item.label}
              </NavLink>
            ))}
          </nav>
        ) : <span className="nav"></span>}
        <div className="top-actions">
          {switchTo && (
            <Link to={switchTo.to} onClick={openOther} className="btn btn-secondary btn-icon" title={switchTo.label} aria-label={switchTo.label}>
              <i className={`bx ${switchTo.icon}`} aria-hidden="true"></i>
            </Link>
          )}
          <ThemeToggle />
          <button type="button" className="btn btn-secondary btn-icon top-logout" onClick={logout} title="Log out" aria-label="Log out">
            <i className="bx bx-log-out" aria-hidden="true"></i>
          </button>
          <button type="button" className="avatar avatar-button" onClick={() => setShowAccount(true)} title={`${user?.name} (${user?.role})`} aria-label="Your account">{initials(user?.name)}</button>
        </div>
      </header>
      {showAccount && <AccountModal onClose={() => setShowAccount(false)} />}

      {nav.length > 0 && (
        <nav ref={tabBarRef} className="tab-bar pill-track" aria-label="Main">
          {nav.map(item => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `tab-link ${isActive ? 'active' : ''}`}>
              <i className={`bx ${item.icon}`} aria-hidden="true"></i>
              {item.label}
            </NavLink>
          ))}
        </nav>
      )}
    </>
  )
}
