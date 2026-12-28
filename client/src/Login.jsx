import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from './auth'
import { login as apiLogin } from './utils/api'
import { useToast } from './ToastContext'
import Field from './components/shared/Field'
import { expand, shake } from './utils/motion'
import Logo from './components/shared/Logo'
import { APP_NAME } from './config'

const ICONS = ['bx-cart', 'bx-package', 'bx-bar-chart-square', 'bx-wallet', 'bx-receipt', 'bx-group', 'bx-credit-card', 'bx-store']

export default function Login(){
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const buttonRef = useRef(null)
  const navigate = useNavigate()
  const auth = useAuth()
  const toast = useToast()

  useEffect(() => { document.title = `Sign in - ${APP_NAME}` }, [])

  async function submit(e){
    e.preventDefault()
    setLoading(true)
    try{
      const { token, user } = await apiLogin(username, password)
      expand(buttonRef.current, () => {
        auth.login(token, user)
        navigate(user.role === 'Admin' ? '/admin/sales' : '/sales')
      }, () => document.querySelector('.shell'))
      toast.showSuccess('Welcome back!')
    }catch(err){
      toast.showError(err.message)
      shake(buttonRef.current)
    }finally{ setLoading(false) }
  }

  return (
    <div className="login">
      <div className="login-brand">
        <div>
          <Logo />
          <h1>{APP_NAME}</h1>
          <p>Sales, stock and finances for the shop floor and the back office.</p>
        </div>
        <div className="rack" aria-hidden="true">
          {ICONS.map((icon, i) => <span key={icon} style={{ '--i': i }}><i className={`bx ${icon}`}></i></span>)}
        </div>
      </div>

      <div className="login-form">
        <form onSubmit={submit}>
          <h2>Sign in</h2>
          {auth.expired && (
            <div className="notice notice-warning" role="status">
              <i className="bx bx-time-five" aria-hidden="true"></i>
              <span>Your session ended. Sign in again to carry on.</span>
            </div>
          )}
          <Field label="Username">
            <input
              value={username}
              onChange={e => setUsername(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              autoFocus
              required
            />
          </Field>
          <div className="field">
            <label htmlFor="password">Password</label>
            <div className="password">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="btn btn-icon btn-ghost"
                onClick={() => setShowPassword(v => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                <i className={`bx ${showPassword ? 'bx-hide' : 'bx-show'}`} aria-hidden="true"></i>
              </button>
            </div>
          </div>
          <button ref={buttonRef} type="submit" className="btn btn-lg btn-block" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  )
}
