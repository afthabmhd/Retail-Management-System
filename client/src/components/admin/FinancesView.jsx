import React, { useEffect, useMemo, useState } from 'react'
import { DayChart } from '../shared/Charts'
import TabNav from '../shared/TabNav'
import DataTable from '../shared/DataTable'
import SplitBar from '../shared/SplitBar'
import Meter from '../shared/Meter'
import PageHeader from '../shared/PageHeader'
import EmptyState from '../shared/EmptyState'
import Figure from '../shared/Figure'
import Slide from '../shared/Slide'
import TileLink from '../shared/TileLink'
import { getAllSales, getFinances, recordPayment } from '../../utils/api'
import { useToast } from '../../ToastContext'
import { dailyTotals } from '../../utils/analytics'
import { dateTime, money } from '../../utils/format'
import { expand } from '../../utils/motion'

const TABS = [
  { id: 'general', label: 'Overview' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'income', label: 'Income' },
]
const ORDER = TABS.map(tab => tab.id)

export default function FinancesView(){
  const [summary, setSummary] = useState(null)
  const [pending, setPending] = useState([])
  const [recent, setRecent] = useState([])
  const [sales, setSales] = useState([])
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('general')
  const toast = useToast()
  const [paymentAmount, setPaymentAmount] = useState('')
  const [selectedPurchase, setSelectedPurchase] = useState(null)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData(){
    setLoading(true)
    try{
      const [finRes, salesRes] = await Promise.all([
        getFinances(),
        getAllSales()
      ])
      setSummary(finRes.summary)
      setPending(finRes.pendingPayments)
      setRecent(finRes.recentExpenses)
      setSales(salesRes)
    }catch(e){
      toast.showError('Failed to load finances')
    }finally{ setLoading(false) }
  }

  async function handlePayment(purchaseId, amount){
    const amt = parseFloat(amount)
    if (!(amt > 0) || !purchaseId) { toast.showError('Enter an amount above zero'); return }
    try{
      await recordPayment({ purchaseId, amountPaid: amt })
      await loadData()
      setPaymentAmount('')
      setSelectedPurchase(null)
      toast.showSuccess('Payment recorded')
    }catch(err){ 
      toast.showError('Payment failed: ' + err.message) 
    }
  }

  const daily = useMemo(() => dailyTotals(sales), [sales])
  const paidExpenses = recent.filter(e => e.AmountPaid >= e.Cost)
  const pendingExpenses = recent.filter(e => e.AmountPaid < e.Cost)

  const suppliers = {}
  pending.forEach(p => {
    suppliers[p.supplierName] = suppliers[p.supplierName] || { name: p.supplierName, due: 0, count: 0 }
    suppliers[p.supplierName].due += p.amountPending
    suppliers[p.supplierName].count += 1
  })
  const owed = Object.values(suppliers).sort((a, b) => b.due - a.due)

  const expenseColumns = [
    { key: 'date', label: 'Date', className: 'nowrap', render: dateTime },
    { key: 'ItemName', label: 'Item', className: 'strong' },
    { key: 'SKU', label: 'SKU', render: v => <span className="sku">{v}</span> },
    { key: 'supplier', label: 'Supplier' },
    { key: 'Count', label: 'Units', className: 'num' },
    { key: 'Cost', label: 'Total cost', className: 'num strong', render: money },
  ]

  const dueColumns = [
    { key: 'purchaseId', label: 'Purchase', render: v => `#${v}` },
    { key: 'supplierName', label: 'Supplier', className: 'strong' },
    { key: 'purchaseDate', label: 'Purchased', className: 'nowrap', render: dateTime },
    { key: 'amountPending', label: 'Amount due', className: 'num strong', render: money },
    { key: '__actions', label: '', render: (v, row) => (
      <form className="row-actions" onSubmit={e => { e.preventDefault(); handlePayment(row.purchaseId, selectedPurchase === row.purchaseId ? paymentAmount : '') }}>
        <input
          aria-label={`Payment amount for purchase ${row.purchaseId}`}
          placeholder="Amount"
          value={selectedPurchase === row.purchaseId ? paymentAmount : ''}
          onChange={e => { setSelectedPurchase(row.purchaseId); setPaymentAmount(e.target.value) }}
          style={{ width: 112, minHeight: 32 }}
          type="number"
          step="0.01"
          min="0"
        />
        <button type="submit" className="btn btn-secondary btn-sm">Record payment</button>
      </form>
    ) },
  ]

  return (
    <>
      <PageHeader title="Finances" description="Money in, stock costs and what you still owe">
        <TabNav tabs={TABS} activeTab={activeTab} onTabChange={setActiveTab} />
      </PageHeader>

      <Slide id={activeTab} order={ORDER}>

      {activeTab === 'general' && loading && !summary && <section className="panel"><DataTable loading /></section>}
      {activeTab === 'general' && !loading && !summary && (
        <section className="panel"><EmptyState icon="bx-wallet" title="No financial data available" /></section>
      )}

      {activeTab === 'general' && summary && (
        <div className="stack">
          <div className="tiles tiles-3">
            <section className="tile tile-ink">
              <div className="tile-head"><h2>Net cash flow</h2><TileLink label="See income" onOpen={tile => expand(tile, () => setActiveTab('income'))} /></div>
              <Figure value={summary.cashFlow} format={money} />
              <p className="muted">Revenue minus the full cost of stock</p>
              <div className="tile-foot">
                <p className="share-line"><span>Stock cost recovered</span><span>{summary.cost > 0 ? Math.round((summary.revenue / summary.cost) * 100) : 0}%</span></p>
                <Meter value={summary.revenue} max={summary.cost} label="Revenue as a share of stock cost" />
              </div>
            </section>
            <section className="tile">
              <div className="tile-head"><h2>Owed by supplier</h2></div>
              {owed.length === 0 ? <EmptyState icon="bx-check-circle" title="Nothing owed" /> : (
                <ul className="feed">
                  {owed.slice(0, 4).map(o => (
                    <li key={o.name} style={{ gridTemplateColumns: 'minmax(0, 1fr) auto' }}>
                      <div><strong>{o.name}</strong><small>{o.count} open {o.count === 1 ? 'purchase' : 'purchases'}</small></div>
                      <span className="num">{money(o.due)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="tile tile-accent">
              <div className="tile-head"><h2>Stock cost</h2><TileLink label="See expenses" onOpen={tile => expand(tile, () => setActiveTab('expenses'))} /></div>
              <Figure value={summary.cost} format={money} />
              <p className="muted">{money(summary.paymentPending)} still to pay</p>
              <div className="tile-foot">
                <SplitBar first={{ label: 'Paid', value: Math.max(0, summary.cost - summary.paymentPending) }} second={{ label: 'Still to pay', value: summary.paymentPending }} />
              </div>
            </section>
          </div>

          <section className="tile tile-plain">
            <div className="tile-head"><h2>Revenue by day</h2><span className="muted">{money(summary.revenue)} to date</span></div>
            <DayChart data={daily} />
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>Payments due</h2>
              {pending.length > 0 && <span className="muted">{pending.length} open, {money(summary.paymentPending)} in total</span>}
            </div>
            <DataTable
              columns={dueColumns}
              data={pending}
              loading={loading}
              emptyMessage={<EmptyState icon="bx-check-circle" title="Nothing due">All purchases are fully paid.</EmptyState>}
              maxHeight="480px"
            />
          </section>
        </div>
      )}

      {activeTab === 'expenses' && (
        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <h2>Awaiting payment</h2>
              <span className="pill pill-warning">{pendingExpenses.length} pending</span>
            </div>
            <DataTable
              columns={[
                ...expenseColumns,
                { key: 'AmountPaid', label: 'Paid', className: 'num', render: money },
                { key: 'amountPending', label: 'Due', className: 'num strong', render: (v, row) => money(row.Cost - row.AmountPaid) },
              ]}
              data={pendingExpenses}
              loading={loading}
              emptyMessage={<EmptyState icon="bx-check-circle" title="No pending expenses" />}
              maxHeight="480px"
            />
          </section>
          <section className="panel">
            <div className="panel-head">
              <h2>Paid</h2>
              <span className="pill pill-success">{paidExpenses.length} paid</span>
            </div>
            <DataTable columns={expenseColumns} data={paidExpenses} loading={loading} emptyMessage="No paid expenses" maxHeight="480px" />
          </section>
        </div>
      )}

      {activeTab === 'income' && (
        <section className="panel">
          <DataTable
            columns={[
              { key: 'Id', label: 'Sale', render: v => `#${v}` },
              { key: 'Timestamp', label: 'Date', className: 'nowrap', render: dateTime },
              { key: 'ItemName', label: 'Item', className: 'strong' },
              { key: 'Category', label: 'Category' },
              { key: 'SalesRepName', label: 'Sales rep' },
              { key: 'FinalPrice', label: 'Revenue', className: 'num strong', render: money },
            ]}
            data={sales}
            loading={loading}
            emptyMessage="No sales yet"
            maxHeight="max(420px, calc(100vh - 190px))"
          />
        </section>
      )}
      </Slide>
    </>
  )
}
