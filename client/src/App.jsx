import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Login from './Login'
import Sales from './Sales'
import Admin from './Admin'
import { useAuth } from './auth'

function PrivateRoute({ children, requireAdmin = false }){
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (requireAdmin && user.role !== 'Admin') return <Navigate to="/sales" replace />
  return children
}

export default function App(){
  return (
    <main>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/sales" element={<PrivateRoute><Sales /></PrivateRoute>} />
        <Route path="/admin/*" element={<PrivateRoute requireAdmin={true}><Admin /></PrivateRoute>} />
      </Routes>
    </main>
  )
}
