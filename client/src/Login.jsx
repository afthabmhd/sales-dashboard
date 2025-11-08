import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from './auth'
import { login as apiLogin } from './utils/api'
import { useToast } from './ToastContext'

export default function Login(){
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [companyName, setCompanyName] = useState('Retail System')
  const navigate = useNavigate()
  const auth = useAuth()
  const toast = useToast()

  // Fetch company name for title
  useEffect(() => {
    async function fetchCompanyName() {
      try {
        const res = await fetch('/api/company-name')
        const data = await res.json()
        if (data.success && data.companyName) {
          setCompanyName(data.companyName)
          document.title = `Login - ${data.companyName}`
        }
      } catch (err) {
        // Ignore error, use default
        document.title = 'Login - Retail System'
      }
    }
    fetchCompanyName()
  }, [])

  async function submit(e){
    e.preventDefault()
    setLoading(true)
    try{
      const res = await apiLogin(username, password)
      if (res && res.token) {
        auth.login(res.token, res.user)
        toast.showSuccess('Welcome back!')
        if (res.user && res.user.role === 'Admin') navigate('/admin')
        else navigate('/sales')
      } else {
        toast.showError('Invalid response from server')
      }
    }catch(err){
      toast.showError(err.message || 'Login failed')
    }finally{ setLoading(false) }
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <div style={{textAlign:'center',marginBottom:40}}>
          <i className='bx bx-store' style={{fontSize:64,color:'var(--primary)',marginBottom:16}}></i>
          <h1 style={{
            margin:0,
            fontSize:32,
            color:'var(--text-primary)',
            fontWeight:'700'
          }}>
            {companyName}
          </h1>
          <p style={{color:'var(--text-secondary)',margin:'8px 0 0 0',fontSize:15}}>Sign in to your account</p>
        </div>

        <form onSubmit={submit}>
          <div style={{marginBottom:20}}>
            <label style={{display:'block',marginBottom:8,fontWeight:600,color:'var(--text-primary)',fontSize:14}}>
              Username
            </label>
            <input 
              value={username} 
              onChange={e=>setUsername(e.target.value)} 
              style={{width:'100%',fontSize:15}}
              placeholder="Enter your username"
              required
            />
          </div>

          <div style={{marginBottom:28}}>
            <label style={{display:'block',marginBottom:8,fontWeight:600,color:'var(--text-primary)',fontSize:14}}>
              Password
            </label>
            <input 
              type="password" 
              value={password} 
              onChange={e=>setPassword(e.target.value)} 
              style={{width:'100%',fontSize:15}}
              placeholder="Enter your password"
              required
            />
          </div>

          <button 
            type="submit" 
            disabled={loading}
            style={{
              width:'100%',
              padding:'12px',
              fontSize:15,
              fontWeight:600,
              background:loading ? '#94a3b8' : 'var(--primary)',
              cursor: loading ? 'not-allowed' : 'pointer',
              display:'flex',
              alignItems:'center',
              justifyContent:'center',
              gap:8
            }}
          >
            {loading ? (
              <>
                <i className='bx bx-loader-alt bx-spin'></i>
                Signing in...
              </>
            ) : (
              <>
                <i className='bx bx-log-in'></i>
                Sign In
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  )
}
