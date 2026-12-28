import React, { useEffect, useRef, useState } from 'react'
import DataTable from '../shared/DataTable'
import EmptyState from '../shared/EmptyState'
import Field from '../shared/Field'
import SearchInput from '../shared/SearchInput'
import { getSales } from '../../utils/api'
import { revenueOf } from '../../utils/analytics'
import { dateTime, dayKey, groupBy, longDay, money, number } from '../../utils/format'
import { useToast } from '../../ToastContext'

const PAGE = 200
const GROUPS = {
  Category: sale => sale.Category,
  SalesRepName: sale => sale.SalesRepName,
  date: sale => longDay(dayKey(sale.Timestamp)),
}

// Every sale, loaded a page at a time while scrolling
export default function AllSales({ onOpenSale }){
  const [sales, setSales] = useState([])
  const [total, setTotal] = useState(null)
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('Timestamp:desc')
  const [group, setGroup] = useState('none')
  const request = useRef(0)
  const toast = useToast()

  // The first page straight away, then a moment after the search or sort changes
  useEffect(() => {
    const id = setTimeout(() => load(0), total === null ? 0 : 250)
    return () => clearTimeout(id)
  }, [q, sort])

  async function load(offset){
    const mine = ++request.current
    setLoading(true)
    try{
      const page = await getSales({ limit: PAGE, offset, q, sort })
      if (mine !== request.current) return // a newer search has replaced this one
      setSales(prev => offset ? [...prev, ...page.data] : page.data)
      setTotal(page.total)
    }catch(e){
      if (mine === request.current) toast.showError('Failed to load sales')
    }finally{
      if (mine === request.current) setLoading(false)
    }
  }

  function onScroll({ currentTarget: el }){
    const nearBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 200
    if (nearBottom && !loading && sales.length < total) load(sales.length)
  }

  const columns = [
    { key: 'Id', label: 'Sale', className: 'num' },
    { key: 'Timestamp', label: 'Date', className: 'nowrap', render: dateTime },
    { key: 'ItemName', label: 'Item', className: 'strong', render: (v, sale) => (
      <>
        <button type="button" className="cell-link" onClick={() => onOpenSale(sale)}>{v}</button>
        <span className="sku">{sale.SKU}</span>
      </>
    ) },
    { key: 'Category', label: 'Category' },
    { key: 'SalesRepName', label: 'Sales rep' },
    { key: 'CustomerId', label: 'Customer', render: v => v ? `#${v}` : <span className="muted">Walk-in</span> },
    { key: 'PaymentMethod', label: 'Paid by', render: v => v || '–' },
    { key: 'Quantity', label: 'Qty', className: 'num', render: v => v ?? '–' },
    { key: 'Price', label: 'Subtotal', className: 'num', render: money },
    { key: 'Discount', label: 'Discount', className: 'num', render: v => v ? money(v) : '–' },
    { key: 'FinalPrice', label: 'Final price', className: 'num strong', render: money },
  ]

  return (
    <>
      <div className="toolbar">
        <SearchInput value={q} onChange={setQ} placeholder="Search by sale number" />
        <Field label="Sort by">
          <select value={sort} onChange={e => setSort(e.target.value)}>
            <option value="Timestamp:desc">Newest first</option>
            <option value="Timestamp:asc">Oldest first</option>
            <option value="FinalPrice:desc">Highest amount</option>
            <option value="FinalPrice:asc">Lowest amount</option>
          </select>
        </Field>
        <Field label="Group by">
          <select value={group} onChange={e => setGroup(e.target.value)}>
            <option value="none">No grouping</option>
            <option value="Category">Category</option>
            <option value="SalesRepName">Sales rep</option>
            <option value="date">Date</option>
          </select>
        </Field>
      </div>

      <section className="panel">
        <div className="table-scroll scroll-own" style={{ maxHeight: 'max(420px, calc(100vh - 270px))' }} onScroll={onScroll} tabIndex={0}>
          {group === 'none' || sales.length === 0 ? (
            <DataTable
              columns={columns}
              data={sales}
              loading={loading}
              emptyMessage={<EmptyState title="No sales match">Try a different sale number.</EmptyState>}
              maxHeight="none"
            />
          ) : groupBy(sales, GROUPS[group]).map(([name, items]) => (
            <div key={name} className="group">
              <div className="group-head">
                <h3>{name}</h3>
                <span className="muted">{items.length} {items.length === 1 ? 'sale' : 'sales'}</span>
                <span className="muted">{money(revenueOf(items))}</span>
              </div>
              <DataTable columns={columns} data={items} maxHeight="none" />
            </div>
          ))}
        </div>
      </section>
      {sales.length > 0 && (
        <p className="muted" style={{ marginTop: 12 }}>
          Showing {number(sales.length)} of {number(total)} sales{loading ? ', loading more…' : ''}
        </p>
      )}
    </>
  )
}
