// Shared display formatting. "SAR" is used instead of the ﷼ glyph because the glyph is
// right-to-left and jumps to the wrong side of the number in left-to-right text.
const amount = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
const whole = new Intl.NumberFormat('en-US')

export function money(value){
  const n = Number(value) || 0
  return `${n < 0 ? '\u2212' : ''}SAR\u00a0${amount.format(Math.abs(n))}`
}

export function number(value){ return whole.format(Math.round(Number(value) || 0)) }

export function axisNumber(value){ return Math.abs(value) >= 10000 ? compact.format(value) : whole.format(value) }

// SQLite stores UTC as "YYYY-MM-DD HH:MM:SS" with no zone, which browsers would read as local time
export function parseTime(value){
  return new Date(/^\d{4}-\d\d-\d\d \d\d:\d\d/.test(value) ? `${value.replace(' ', 'T')}Z` : value)
}

// The local calendar day as "YYYY-MM-DD"
export function dayKey(timestamp){
  const d = parseTime(timestamp)
  if (!timestamp || isNaN(d)) return 'Unknown'
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-')
}

export function dateTime(value){
  if (!value) return '\u2013'
  const d = parseTime(value)
  if (isNaN(d)) return String(value)
  return d.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function shortDay(key){
  const d = new Date(`${key}T00:00:00`)
  return isNaN(d) ? key : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

export function longDay(key){
  const d = new Date(`${key}T00:00:00`)
  return isNaN(d) ? key : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

export function initials(name){
  return String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()
}

export function shiftDay(key, days){
  const d = new Date(`${key}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

// [[name, rows], ...] in the order the names first appear
export function groupBy(rows, nameOf){
  const groups = new Map()
  rows.forEach(row => {
    const name = nameOf(row) || 'Unknown'
    if (groups.has(name)) groups.get(name).push(row)
    else groups.set(name, [row])
  })
  return [...groups]
}
