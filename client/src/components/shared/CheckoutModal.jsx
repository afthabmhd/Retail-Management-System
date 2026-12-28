import React, { useEffect, useState } from 'react'
import Modal from './Modal'
import { getCustomers } from '../../utils/api'
import { money, number } from '../../utils/format'
import { useToast } from '../../ToastContext'

const POINT_VALUE = 0.1 // 10 points are worth 1, the same as on the server
const METHODS = [
  { name: 'Cash', icon: 'bx-money' },
  { name: 'Card', icon: 'bx-credit-card' },
  { name: 'UPI', icon: 'bx-transfer' },
  { name: 'Mobile Wallet', icon: 'bx-mobile' },
]

export default function CheckoutModal({ cart, onClose, onConfirm }){
  const [paymentMethod, setPaymentMethod] = useState('Cash')
  const [customers, setCustomers] = useState([])
  const [name, setName] = useState('')
  const [customer, setCustomer] = useState(null)
  const [points, setPoints] = useState(null) // null when points aren't being used
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  useEffect(() => {
    getCustomers().then(setCustomers, () => toast.showError('Failed to load loyalty customers'))
  }, [])

  const typed = name.trim().toLowerCase()
  const matches = typed && !customer ? customers.filter(c => c.name.toLowerCase().includes(typed)) : []

  function choose(next, text){
    setCustomer(next)
    setName(text)
    setPoints(null)
  }

  function changeName(text){
    const exact = customers.find(c => c.name.toLowerCase() === text.trim().toLowerCase())
    choose(exact || null, text)
  }

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const maxPoints = customer ? Math.min(customer.loyaltyPoints, Math.floor(subtotal / POINT_VALUE)) : 0
  const used = Math.min(points || 0, maxPoints)
  const discount = used * POINT_VALUE
  const total = subtotal - discount
  const earned = Math.floor(total)

  async function complete(){
    setSaving(true)
    try{
      await onConfirm({ paymentMethod, customerId: customer?.custId, pointsApplied: used, total })
    }catch(e){
      setSaving(false) // the page has already shown the error; stay open so the sale can be retried
    }
  }

  const footer = (
    <>
      <button type="button" className="btn btn-secondary btn-lg" onClick={onClose}>Cancel</button>
      <button type="button" className="btn btn-lg" style={{ flex: 1 }} onClick={complete} disabled={saving}>
        {saving ? 'Processing…' : `Complete sale, ${money(total)}`}
      </button>
    </>
  )

  return (
    <Modal title="Checkout" onClose={onClose} footer={footer}>
      <div className="checkout">
        <ul className="receipt">
          {cart.map(item => (
            <li key={item.SKU}>
              <span>{item.ItemName} <span className="muted">× {item.quantity}</span></span>
              <span className="num">{money(item.price * item.quantity)}</span>
            </li>
          ))}
        </ul>

        <section>
          <h3><label htmlFor="checkout-customer">Loyalty customer</label></h3>
          <div className="combo">
            <input
              id="checkout-customer"
              type="text"
              autoComplete="off"
              placeholder="Search by name, or leave blank for a walk-in"
              value={name}
              onChange={e => changeName(e.target.value)}
            />
            {matches.length > 0 && (
              <div className="combo-list">
                {matches.map(match => (
                  <button type="button" className="combo-item" key={match.custId} onClick={() => choose(match, match.name)}>
                    <span>
                      {match.name}
                      <small>{[match.phone, match.email].filter(Boolean).join(', ')}</small>
                    </span>
                    <span className="pill pill-primary">{number(match.loyaltyPoints)} points</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {customer && (
            <div className="loyalty">
              <div className="sum">
                <span>{number(customer.loyaltyPoints)} points available</span>
                <span className="strong">worth {money(customer.loyaltyPoints * POINT_VALUE)}</span>
              </div>
              {maxPoints > 0 && (
                <label className="check">
                  <input type="checkbox" checked={points !== null} onChange={e => setPoints(e.target.checked ? maxPoints : null)} />
                  Use points on this sale
                </label>
              )}
              {points !== null && (
                <div className="points">
                  <input type="range" aria-label="Points to use" min="0" max={maxPoints} value={used} onChange={e => setPoints(Number(e.target.value))} />
                  <input type="number" aria-label="Points to use" min="0" max={maxPoints} value={used} onChange={e => setPoints(Math.max(0, parseInt(e.target.value, 10) || 0))} />
                </div>
              )}
              <span className="muted">
                Earns {number(earned)} points. Balance after this sale: {number(customer.loyaltyPoints - used + earned)}.
              </span>
            </div>
          )}

          {typed && !customer && matches.length === 0 && (
            <div className="notice notice-warning" style={{ marginTop: 12 }}>
              <i className="bx bx-info-circle" aria-hidden="true"></i>
              <span>No loyalty customer with that name. This will be recorded as a walk-in sale.</span>
            </div>
          )}
        </section>

        <section>
          <h3 id="pay-label">Payment method</h3>
          <div className="pay" role="group" aria-labelledby="pay-label">
            {METHODS.map(method => (
              <button type="button" key={method.name} className="pay-option" aria-pressed={paymentMethod === method.name} onClick={() => setPaymentMethod(method.name)}>
                <i className={`bx ${method.icon}`} aria-hidden="true"></i>
                {method.name}
              </button>
            ))}
          </div>
        </section>

        <section>
          {discount > 0 && (
            <>
              <div className="sum"><span>Subtotal</span><span>{money(subtotal)}</span></div>
              <div className="sum"><span>Loyalty discount</span><span>{money(-discount)}</span></div>
            </>
          )}
          <div className="sum"><span className="strong">Total</span><span className="sum-total">{money(total)}</span></div>
        </section>
      </div>
    </Modal>
  )
}
