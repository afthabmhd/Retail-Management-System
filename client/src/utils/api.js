import { dayKey } from './format'

const API_BASE = import.meta.env.VITE_API_BASE || '/api'

// Set by AuthProvider and sent with every request
let token = null
export function setToken(value){ token = value }

async function request(path, { method = 'GET', body, signedIn = true } = {}){
  const headers = {}
  if (body) headers['Content-Type'] = 'application/json'
  if (signedIn && token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(API_BASE + path, { method, headers, body: body && JSON.stringify(body) })
  const data = await res.json().catch(() => null)
  if (res.ok) return data

  // A signed-in session that has ended. The login page takes over; never settling keeps the
  // page being left from adding its own errors.
  if (res.status === 401 && headers.Authorization) {
    window.dispatchEvent(new Event('session-ended'))
    return new Promise(() => {})
  }
  const error = new Error(data?.message || `Request failed: ${res.status}`)
  error.status = res.status
  throw error
}

// "?a=1&b=2", leaving out empty values
function query(params){
  const used = Object.entries(params).filter(([, value]) => value !== undefined && value !== '')
  return used.length ? `?${new URLSearchParams(used)}` : ''
}

const list = async path => (await request(path)).data
const stockPath = sku => `/inventory/${encodeURIComponent(sku)}`

/* Account */
export const login = (username, password) => request('/login', { method: 'POST', body: { username, password }, signedIn: false })
export const logout = () => request('/logout', { method: 'POST' })
export const changePassword = body => request('/password', { method: 'PUT', body })

/* Inventory */
export const getInventory = (params = {}) => list('/inventory' + query(params))
export const addStock = body => request('/purchase-stock', { method: 'POST', body })
export const updateInventory = (sku, location, body) => request(stockPath(sku) + query({ location }), { method: 'PUT', body })
export const deleteInventory = (sku, location) => request(stockPath(sku) + query({ location }), { method: 'DELETE' })
export const moveToStore = (sku, quantity) => request(`${stockPath(sku)}/move`, { method: 'POST', body: { quantity } })

/* Sales */
export const getSales = (params = {}) => request('/sales' + query(params))
export const postSale = body => request('/sales', { method: 'POST', body })

// Every sale, newest first, each with the local `day` it was made. The API returns at most
// 1000 at a time; paging from the oldest means a sale made meanwhile can't shift the pages.
export async function getAllSales(){
  const sales = []
  let total
  do {
    const page = await getSales({ limit: 1000, offset: sales.length, sort: 'Id:asc' })
    if (!page.data.length) break
    page.data.forEach(sale => sales.push({ ...sale, day: dayKey(sale.Timestamp) }))
    total = page.total
  } while (sales.length < total)
  return sales.sort((a, b) => (a.Timestamp < b.Timestamp ? 1 : a.Timestamp > b.Timestamp ? -1 : b.Id - a.Id))
}

/* Customers and users */
export const getCustomers = () => list('/customers')
export const createCustomer = body => request('/customers', { method: 'POST', body })
export const deleteCustomer = id => request(`/customers/${id}`, { method: 'DELETE' })
export const getUsers = () => list('/users')
export const createUser = body => request('/users', { method: 'POST', body })
export const deleteUser = id => request(`/users/${id}`, { method: 'DELETE' })

/* Finances and activity */
export const getFinances = () => request('/finances')
export const recordPayment = body => request('/finances/payment', { method: 'PUT', body })
export const getLogs = (params = {}) => list('/logs' + query(params))
