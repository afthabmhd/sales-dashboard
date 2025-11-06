import React from 'react'
import { Link, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import UsersView from './components/admin/UsersView'
import InventoryView from './components/admin/InventoryView'
import CustomersView from './components/admin/CustomersView'
import LogsView from './components/admin/LogsView'
import SalesView from './components/admin/SalesView'
import FinancesView from './components/admin/FinancesView'
import { useAuth } from './auth'

export default function Admin(){
  const { user, logout } = useAuth()
  const location = useLocation()

  const isActive = (path) => location.pathname.includes(path)

  return (
    <div className="container">
      {/* Simple Header - Normal Website Style */}
      <div style={{
        display:'flex',
        justifyContent:'space-between',
        alignItems:'center',
        padding:'20px 0',
        marginBottom:24,
        borderBottom:'2px solid #e5e7eb'
      }}>
        <div>
          <h1 style={{margin:0,fontSize:28,fontWeight:700,color:'#2563eb'}}>
            New Elegance Men's Wear
          </h1>
          <p style={{margin:'4px 0 0 0',color:'#64748b',fontSize:14}}>
            Welcome back, <strong>{user ? user.name : '...'}</strong>
          </p>
        </div>
        <button onClick={logout} style={{background:'#ef4444',display:'flex',alignItems:'center',gap:8}}>
          <i className='bx bx-log-out'></i>
          Logout
        </button>
      </div>
      
      <div style={{marginBottom:24}}>
        <Routes>
          <Route path="/" element={<Navigate to="sales" replace />} />
          <Route path="sales" element={<SalesView />} />
          <Route path="inventory" element={<InventoryView />} />
          <Route path="finances" element={<FinancesView />} />
          <Route path="customers" element={<CustomersView />} />
          <Route path="users" element={<UsersView />} />
          <Route path="logs" element={<LogsView />} />
        </Routes>
      </div>

      {/* Compact Bottom Navigation Bar - Reordered */}
      <nav className="bottom-nav">
        <Link to="sales" className={`nav-item ${isActive('sales') ? 'active' : ''}`}>
          <i className='bx bx-line-chart nav-icon'></i>
        </Link>
        
        <Link to="inventory" className={`nav-item ${isActive('inventory') ? 'active' : ''}`}>
          <i className='bx bx-package nav-icon'></i>
        </Link>
        
        <Link to="finances" className={`nav-item ${isActive('finances') ? 'active' : ''}`}>
          <i className='bx bx-wallet nav-icon'></i>
        </Link>
        
        <Link to="customers" className={`nav-item ${isActive('customers') ? 'active' : ''}`}>
          <i className='bx bx-group nav-icon'></i>
        </Link>
        
        <Link to="users" className={`nav-item ${isActive('users') ? 'active' : ''}`}>
          <i className='bx bx-user nav-icon'></i>
        </Link>
        
        <Link to="logs" className={`nav-item ${isActive('logs') ? 'active' : ''}`}>
          <i className='bx bx-list-ul nav-icon'></i>
        </Link>
      </nav>
    </div>
  )
}
