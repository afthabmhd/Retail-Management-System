import React, { useEffect, useState } from 'react'
import AllSales from './AllSales'
import SalesAnalytics from './SalesAnalytics'
import DataTable from '../shared/DataTable'
import PageHeader from '../shared/PageHeader'
import SaleModal from '../shared/SaleModal'
import Slide from '../shared/Slide'
import TabNav from '../shared/TabNav'
import { getAllSales, getInventory } from '../../utils/api'
import { currentView, expand } from '../../utils/motion'
import { useToast } from '../../ToastContext'

const VIEWS = ['analytics', 'all']
const PERIODS = [
  { id: '7', label: '7 days' },
  { id: '30', label: '30 days' },
  { id: 'all', label: 'All time' },
]

export default function SalesView(){
  const [view, setView] = useState('analytics')
  const [period, setPeriod] = useState('30')
  const [records, setRecords] = useState(null) // { sales, stock }
  const [openSale, setOpenSale] = useState(null)
  const [openedFrom, setOpenedFrom] = useState('sales') // the tile All sales goes back into
  const toast = useToast()

  useEffect(() => {
    Promise.all([getAllSales(), getInventory()]).then(([sales, inventory]) => {
      const stock = {}
      inventory.forEach(item => { stock[item.SKU] = (stock[item.SKU] || 0) + item.Count })
      setRecords({ sales, stock })
    }).catch(() => {
      setRecords({ sales: [], stock: {} })
      toast.showError('Failed to load sales')
    })
  }, [])

  function showAll(source){
    const tile = source.closest('.tile')
    setOpenedFrom(tile?.dataset.tile || 'sales')
    expand(tile || source, () => setView('all'))
  }

  function showAnalytics(){
    expand(currentView(), () => setView('analytics'), () => document.querySelector(`[data-tile=${openedFrom}]`))
  }

  return (
    <>
      {view === 'analytics' ? (
        <PageHeader title="Sales" description="How the store is selling">
          <TabNav tabs={PERIODS} activeTab={period} onTabChange={setPeriod} label="Period" />
          <button type="button" className="btn" onClick={e => showAll(e.currentTarget)}>
            <i className="bx bx-list-ul" aria-hidden="true"></i>
            All sales
          </button>
        </PageHeader>
      ) : (
        <PageHeader title="Sales" description="Every sale on record">
          <button type="button" className="btn" onClick={showAnalytics}>
            <i className="bx bx-bar-chart-square" aria-hidden="true"></i>
            Analytics
          </button>
        </PageHeader>
      )}

      <Slide id={view} order={VIEWS}>
        {view === 'all' && <AllSales onOpenSale={setOpenSale} />}
        {view === 'analytics' && (records
          ? <SalesAnalytics {...records} period={period} onOpenSale={setOpenSale} onShowAll={showAll} />
          : <section className="tile"><DataTable loading /></section>)}
      </Slide>

      {openSale && <SaleModal sale={openSale} onClose={() => setOpenSale(null)} />}
    </>
  )
}
