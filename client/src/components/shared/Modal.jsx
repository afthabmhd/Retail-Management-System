import React, { useEffect, useId, useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { openDialog } from '../../utils/motion'

const FOCUSABLE = 'button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href]'

export default function Modal({ title = '', children, footer, onClose, size }){
  const ref = useRef(null)
  const overlayRef = useRef(null)
  const titleId = useId()
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  // Grows out of the button that was clicked, and back into it on the way out
  useLayoutEffect(() => openDialog(overlayRef.current), [])

  useEffect(() => {
    const previous = document.activeElement
    const node = ref.current
    if (!node.contains(document.activeElement)) {
      const first = node.querySelector('.modal-body input, .modal-body select')
      ;(first || node).focus({ preventScroll: true })
    }
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function onKey(e){
      if (e.key === 'Escape') { closeRef.current(); return }
      if (e.key !== 'Tab') return
      const items = [...node.querySelectorAll(FOCUSABLE)]
      if (items.length === 0) return
      const first = items[0], last = items[items.length - 1]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === node)) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      if (previous && previous.focus) previous.focus({ preventScroll: true })
    }
  }, [])

  return createPortal(
    <div ref={overlayRef} className="modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={ref} className={`modal ${size === 'sm' ? 'modal-sm' : ''}`} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
        <div className="modal-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">
            <i className="bx bx-x" aria-hidden="true"></i>
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>,
    document.body
  )
}
