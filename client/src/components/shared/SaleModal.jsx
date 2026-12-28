import React from 'react'
import Modal from './Modal'
import Garment from './Garment'
import { dateTime, money, number } from '../../utils/format'

// One line of a sale. Quantity and payment weren't stored for older sales.
export default function SaleModal({ sale, onClose }){
  const rows = [
    ['Quantity', sale.Quantity ? number(sale.Quantity) : 'Not recorded'],
    ['Paid by', sale.PaymentMethod || 'Not recorded'],
    ['Customer', sale.CustomerId ? `Loyalty customer #${sale.CustomerId}` : 'Walk-in'],
    ['Sales rep', sale.SalesRepName],
    ['Date', dateTime(sale.Timestamp)],
  ]
  return (
    <Modal title={`Sale #${sale.Id}`} onClose={onClose} size="sm">
      <div className="product-cell sale-item">
        <Garment of={`${sale.SKU} ${sale.ItemName}`} />
        <div><strong>{sale.ItemName}</strong><small>{sale.SKU}, {sale.Category}</small></div>
      </div>
      <dl className="details">
        {rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
      </dl>
      {sale.Discount > 0 && (
        <>
          <div className="sum"><span>Subtotal</span><span>{money(sale.Price)}</span></div>
          <div className="sum"><span>Discount</span><span>{money(-sale.Discount)}</span></div>
        </>
      )}
      <div className="sum"><span className="strong">Total</span><span className="sum-total">{money(sale.FinalPrice)}</span></div>
    </Modal>
  )
}
