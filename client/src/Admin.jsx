import React, { useLayoutEffect } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import UsersView from './components/admin/UsersView'
import InventoryView from './components/admin/InventoryView'
import CustomersView from './components/admin/CustomersView'
import LogsView from './components/admin/LogsView'
import SalesView from './components/admin/SalesView'
import FinancesView from './components/admin/FinancesView'
import TopBar from './components/shared/TopBar'
import Slide from './components/shared/Slide'

const NAV = [
  { to: 'sales', label: 'Sales', icon: 'bx-bar-chart-square' },
  { to: 'inventory', label: 'Inventory', icon: 'bx-package' },
  { to: 'finances', label: 'Finances', icon: 'bx-wallet' },
  { to: 'customers', label: 'Customers', icon: 'bx-group' },
  { to: 'users', label: 'Users', icon: 'bx-user' },
  { to: 'logs', label: 'Activity', icon: 'bx-list-ul' },
]

const ORDER = NAV.map(item => item.to)

export default function Admin(){
  const { pathname } = useLocation()
  useLayoutEffect(() => { window.scrollTo(0, 0) }, [pathname])

  return (
    <div className="shell">
      <TopBar nav={NAV} switchTo={{ to: '/sales', label: 'Open point of sale', icon: 'bx-cart' }} />
      <Slide id={pathname.split('/')[2]} order={ORDER}><Routes>
        <Route path="/" element={<Navigate to="sales" replace />} />
        <Route path="sales" element={<SalesView />} />
        <Route path="inventory" element={<InventoryView />} />
        <Route path="finances" element={<FinancesView />} />
        <Route path="customers" element={<CustomersView />} />
        <Route path="users" element={<UsersView />} />
        <Route path="logs" element={<LogsView />} />
      </Routes></Slide>
    </div>
  )
}
