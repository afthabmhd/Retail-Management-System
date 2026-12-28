import { dayKey, shiftDay } from './format'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const add = (map, key, amount) => map.set(key, (map.get(key) || 0) + amount)
export const revenueOf = sales => sales.reduce((sum, sale) => sum + sale.FinalPrice, 0)

// Revenue and number of sales per day, with empty days filled in so the time axis is even.
// The range defaults to the first and last sale.
export function dailyTotals(sales, from, to){
  const days = new Map()
  sales.forEach(sale => {
    const day = days.get(sale.day) || { revenue: 0, count: 0 }
    day.revenue += sale.FinalPrice
    day.count += 1
    days.set(sale.day, day)
  })
  const keys = [...days.keys()].sort()
  if (!keys.length) return []
  const out = []
  for (let date = from || keys[0]; date <= (to || keys.at(-1)); date = shiftDay(date, 1)) {
    out.push({ date, ...(days.get(date) || { revenue: 0, count: 0 }) })
  }
  return out
}

// Everything the Sales page shows for a period: '7', '30' or 'all' days
export function summarise(everySale, period){
  const today = dayKey(new Date())
  const from = period === 'all' ? undefined : shiftDay(today, 1 - Number(period))
  const sales = from ? everySale.filter(sale => sale.day >= from) : everySale
  const revenue = revenueOf(sales)

  // Compare with the period before, when there are records for all of it
  let previous = null
  if (from) {
    const previousFrom = shiftDay(from, -Number(period))
    const before = everySale.filter(sale => sale.day >= previousFrom && sale.day < from)
    const amount = revenueOf(before)
    if (amount > 0 && everySale.some(sale => sale.day <= previousFrom)) previous = { amount, change: Math.round((revenue / amount - 1) * 100) }
  }

  const byCategory = new Map()
  const products = new Map()
  const members = new Set()
  let memberRevenue = 0
  sales.forEach(sale => {
    add(byCategory, sale.Category, sale.FinalPrice)
    const product = products.get(sale.SKU) || { SKU: sale.SKU, name: sale.ItemName, units: 0, revenue: 0 }
    product.units += sale.Quantity || 1 // older sales have no quantity
    product.revenue += sale.FinalPrice
    products.set(sale.SKU, product)
    if (sale.CustomerId) {
      members.add(sale.CustomerId)
      memberRevenue += sale.FinalPrice
    }
  })

  const daily = dailyTotals(sales, from, from && today)
  const weekdays = WEEKDAYS.map(name => ({ name, revenue: 0 }))
  daily.forEach(day => { weekdays[(new Date(day.date).getUTCDay() + 6) % 7].revenue += day.revenue })

  return {
    sales,
    revenue,
    previous,
    daily,
    weekdays,
    memberRevenue,
    members: members.size,
    categories: [...byCategory].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
    bestSellers: [...products.values()].sort((a, b) => b.units - a.units || b.revenue - a.revenue).slice(0, 5),
  }
}
