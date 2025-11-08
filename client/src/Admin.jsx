import React, { useState, useEffect } from 'react'
import { Link, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import UsersView from './components/admin/UsersView'
import InventoryView from './components/admin/InventoryView'
import CustomersView from './components/admin/CustomersView'
import LogsView from './components/admin/LogsView'
import SalesView from './components/admin/SalesView'
import FinancesView from './components/admin/FinancesView'
import { useAuth } from './auth'

function ThemeToggle(){
  const [theme, setTheme] = useState(() => {
    try{ return localStorage.getItem('theme') || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') }
    catch(e){ return 'light' }
  })

  useEffect(()=>{
    try{ localStorage.setItem('theme', theme) }catch(e){}
    document.body.classList.toggle('dark', theme === 'dark')
  },[theme])

  return (
    <button 
      className="btn" 
      onClick={() => setTheme(prev => prev === 'dark' ? 'light' : 'dark')} 
      title="Toggle theme"
      style={{background:'var(--hover-bg)',color:'var(--text-primary)',border:'2px solid var(--border)'}}
    >
      {theme === 'dark' ? <i className='bx bx-sun' style={{fontSize:18}}></i> : <i className='bx bx-moon' style={{fontSize:18}}></i>}
    </button>
  )
}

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
        padding:'24px 0',
        marginBottom:32,
        borderBottom:'2px solid var(--border)'
      }}>
        <div>
          <h1 className="page-title">New Elegance Men's Wear</h1>
          <p className="muted" style={{marginTop:8,marginBottom:0,fontSize:15}}>
            Welcome back, <strong style={{color:'var(--text-primary)'}}>{user ? user.name : '...'}</strong>
          </p>
        </div>
        <div style={{display:'flex',alignItems:'center',gap:10}}>
          {/* Theme toggle */}
          <ThemeToggle />
          <button onClick={logout} className="btn" style={{background:'var(--danger)'}}>
            <i className='bx bx-log-out'></i>
            <span>Logout</span>
          </button>
        </div>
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
