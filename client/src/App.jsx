// Placeholder App.jsx
import React, { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Login from './Login'
import Sales from './Sales'
import Admin from './Admin'
import { useAuth } from './auth'

const API_URL = import.meta.env.VITE_API_URL || ''

function PrivateRoute({ children, requireAdmin = false }){
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (requireAdmin && user.role !== 'Admin') return <Navigate to="/sales" replace />
  return children
}

export default function App(){
  const { token } = useAuth()

  // Fetch and set dynamic company name as page title
  useEffect(() => {
    const fetchCompanyName = async () => {
      if (token) {
        try {
          const res = await fetch(`${API_URL}/api/settings`, {
            headers: { 'Authorization': `Bearer ${token}` }
          })
          const data = await res.json()
          if (data.success && data.companyName) {
            document.title = data.companyName
          }
        } catch (err) {
          console.error('Failed to fetch company name:', err)
        }
      }
    }
    fetchCompanyName()
  }, [token])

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
