import React, { useState } from 'react'
import Modal from './Modal'

export default function ConfirmModal({ title, children, confirmLabel = 'Delete', onConfirm, onClose }){
  const [busy, setBusy] = useState(false)

  async function confirm(){
    setBusy(true)
    await onConfirm()
    onClose()
  }

  return (
    <Modal title={title} onClose={onClose} size="sm">
      <p>{children}</p>
      <div className="form-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
        <button type="button" className="btn btn-danger" onClick={confirm} disabled={busy}>{confirmLabel}</button>
      </div>
    </Modal>
  )
}
