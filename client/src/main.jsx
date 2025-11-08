import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './styles.css'

// Initialize theme from localStorage or system preference
try{
  const saved = localStorage.getItem('theme')
  const prefersDark = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
  const theme = saved || (prefersDark ? 'dark' : 'light')
  if (theme === 'dark') document.body.classList.add('dark')
  else document.body.classList.remove('dark')
}catch(e){/* ignore if localStorage not available */}
import { AuthProvider } from './auth'
import { ToastProvider } from './ToastContext'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  </React.StrictMode>
)
