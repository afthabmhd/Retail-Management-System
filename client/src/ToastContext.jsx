import React, { createContext, useCallback, useContext, useMemo, useState } from 'react'

const ToastContext = createContext(null)

export function ToastProvider({ children }){
  const [toasts, setToasts] = useState([])

  const push = useCallback((type, text) => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, type, text }])
    // errors stay longer; the last moment is the fade out
    const time = type === 'error' ? 6000 : 3500
    setTimeout(() => setToasts(t => t.map(x => x.id === id ? { ...x, leaving: true } : x)), time)
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), time + 180)
  }, [])

  // stays the same object, so a toast doesn't redraw the page behind it
  const value = useMemo(() => ({ showSuccess: text => push('success', text), showError: text => push('error', text) }), [push])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map(t => (
          <div key={t.id} className={`toast ${t.type === 'error' ? 'toast-error' : ''} ${t.leaving ? 'toast-leaving' : ''}`}>
            <i className={t.type === 'success' ? 'bx bx-check-circle' : 'bx bx-error-circle'} aria-hidden="true"></i>
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(){
  return useContext(ToastContext)
}
