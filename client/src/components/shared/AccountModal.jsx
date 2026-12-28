import React, { useState } from 'react'
import Modal from './Modal'
import Field from './Field'
import { changePassword } from '../../utils/api'
import { useAuth } from '../../auth'
import { useToast } from '../../ToastContext'

const MIN_LENGTH = 8

export default function AccountModal({ onClose }){
  const { user, logout } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ current: '', next: '', repeat: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function change(key){ return e => { setError(''); setForm(prev => ({ ...prev, [key]: e.target.value })) } }

  async function save(e){
    e.preventDefault()
    if (form.next.length < MIN_LENGTH) { setError(`The new password needs at least ${MIN_LENGTH} characters.`); return }
    if (form.next !== form.repeat) { setError('The new passwords don\u2019t match.'); return }
    setSaving(true)
    try{
      await changePassword({ currentPassword: form.current, newPassword: form.next })
      toast.showSuccess('Password changed')
      onClose()
    }catch(err){
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <Modal title="Your account" onClose={onClose} size="sm">
      <p className="account-line">
        <span><strong>{user?.name}</strong><br /><span className="muted">{user?.username}, {user?.role}</span></span>
        <button type="button" className="btn btn-secondary btn-sm" onClick={logout}>Log out</button>
      </p>
      <form onSubmit={save}>
        <h3 style={{ marginBottom: 14 }}>Change password</h3>
        <div className="stack" style={{ gap: 16 }}>
          <Field label="Current password"><input type="password" autoComplete="current-password" value={form.current} onChange={change('current')} required /></Field>
          <Field label={`New password (${MIN_LENGTH} characters or more)`}><input type="password" autoComplete="new-password" value={form.next} onChange={change('next')} required /></Field>
          <Field label="Repeat new password"><input type="password" autoComplete="new-password" value={form.repeat} onChange={change('repeat')} required /></Field>
          {error && <div className="notice notice-danger" role="alert"><i className="bx bx-error-circle" aria-hidden="true"></i><span>{error}</span></div>}
        </div>
        {/* tells password managers which account this is */}
        <input type="text" autoComplete="username" value={user?.username || ''} readOnly hidden />
        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn" disabled={saving}>{saving ? 'Saving\u2026' : 'Change password'}</button>
        </div>
      </form>
    </Modal>
  )
}
