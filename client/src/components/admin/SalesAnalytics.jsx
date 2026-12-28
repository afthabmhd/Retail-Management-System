import React, { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import BarChart from '../shared/BarChart'
import { DayChart, LineChart } from '../shared/Charts'
import EmptyState from '../shared/EmptyState'
import Figure from '../shared/Figure'
import Garment from '../shared/Garment'
import SplitBar from '../shared/SplitBar'
import TileLink from '../shared/TileLink'
import { summarise } from '../../utils/analytics'
import { dateTime, money, number } from '../../utils/format'
import { expand } from '../../utils/motion'

export default function SalesAnalytics({ sales: everySale, stock, period, onOpenSale, onShowAll }){
  const navigate = useNavigate()
  const { sales, revenue, previous, daily, weekdays, memberRevenue, members, categories, bestSellers } =
    useMemo(() => summarise(everySale, period), [everySale, period])
  const bestWeekday = Math.max(...weekdays.map(day => day.revenue))

  return (
    <div className="stack">
      <div className="tiles tiles-top">
        <section className="tile">
          <div className="tile-head">
            <h2>Revenue</h2>
            {previous && <span className="delta">{previous.change > 0 ? '+' : ''}{previous.change}%</span>}
          </div>
          <Figure value={revenue} format={money} />
          <p className="muted">{previous ? `${money(previous.amount)} in the ${period} days before` : 'By day of the week'}</p>
          <div className="tile-foot">
            <ul className="weekdays" aria-label="Revenue by day of the week">
              {weekdays.map(day => (
                <li key={day.name} className={day.revenue > 0 && day.revenue === bestWeekday ? 'peak' : ''} title={`${day.name}: ${money(day.revenue)}`}>
                  <b style={{ height: `${bestWeekday ? (day.revenue / bestWeekday) * 100 : 0}%` }}></b>
                  {day.name}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="tile tile-ink" data-tile="sales">
          <div className="tile-head"><h2>Sales</h2><TileLink label="See all sales" onOpen={onShowAll} /></div>
          <Figure value={sales.length} format={number} />
          <p className="muted">{money(sales.length ? revenue / sales.length : 0)} on average</p>
          <div className="tile-foot"><LineChart data={daily} /></div>
        </section>

        <section className="tile tile-accent">
          <div className="tile-head"><h2>Loyalty members</h2><TileLink label="Open customers" onOpen={tile => expand(tile, () => navigate('/admin/customers'))} /></div>
          <Figure value={members} format={number} />
          <p className="muted">{members === 1 ? 'member' : 'members'} bought in this period</p>
          <div className="tile-foot">
            <SplitBar first={{ label: 'Members', value: memberRevenue }} second={{ label: 'Walk-ins', value: revenue - memberRevenue }} />
          </div>
        </section>

        <section className="tile" data-tile="latest">
          <div className="tile-head">
            <h2>Latest sales</h2>
            <button type="button" className="link" onClick={e => onShowAll(e.currentTarget)}>See all</button>
          </div>
          {sales.length === 0 ? <EmptyState icon="bx-receipt" title="No sales in this period" /> : (
            <ul className="feed">
              {sales.slice(0, 4).map(sale => (
                <li key={sale.Id}>
                  <button type="button" className="feed-item" onClick={() => onOpenSale(sale)}>
                    <Garment of={`${sale.SKU} ${sale.ItemName}`} />
                    <span><strong>{sale.ItemName}</strong><small>{dateTime(sale.Timestamp)}</small></span>
                    <span className="num">{money(sale.FinalPrice)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="tiles tiles-main">
        <section className="tile tile-plain">
          <div className="tile-head"><h2>Top categories</h2></div>
          <BarChart data={categories} total={revenue} />
        </section>
        <section className="tile tile-plain wide">
          <div className="tile-head"><h2>Revenue by day</h2><span className="muted">SAR</span></div>
          <div className="tile-foot" style={{ paddingTop: 0 }}><DayChart data={daily} /></div>
        </section>
        <section className="tile tile-plain">
          <div className="tile-head"><h2>Best sellers</h2><TileLink label="Open inventory" onOpen={tile => expand(tile, () => navigate('/admin/inventory'))} /></div>
          {bestSellers.length === 0 ? <EmptyState title="No sales in this period" /> : (
            <table className="mini">
              <thead><tr><th scope="col">Item</th><th scope="col" className="num">Stock</th><th scope="col" className="num">Sold</th></tr></thead>
              <tbody>
                {bestSellers.map(product => (
                  <tr key={product.SKU}>
                    <td><div className="product-cell"><Garment of={`${product.SKU} ${product.name}`} /><div>{product.name}<small>{money(product.revenue)}</small></div></div></td>
                    <td className="num">{stock[product.SKU] ?? '–'}</td>
                    <td className="num">{number(product.units)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  )
}
