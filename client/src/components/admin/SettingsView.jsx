import React, { useState, useEffect } from 'react'

const API_URL = import.meta.env.VITE_API_URL || ''

export default function SettingsView() {
  const [companyName, setCompanyName] = useState('')
  const [newCompanyName, setNewCompanyName] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('') // 'success' or 'error'

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordLoading, setPasswordLoading] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState('')
  const [passwordMessageType, setPasswordMessageType] = useState('')

  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchSettings = async () => {
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/api/settings`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const data = await res.json()
      if (data.success) {
        setCompanyName(data.companyName)
        setNewCompanyName(data.companyName)
      }
    } catch (err) {
      console.error('Failed to fetch settings:', err)
    }
  }

  const handleUpdateCompanyName = async (e) => {
    e.preventDefault()
    if (!newCompanyName.trim()) {
      setMessage('Company name cannot be empty')
      setMessageType('error')
      return
    }

    setLoading(true)
    setMessage('')
    
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/api/settings/company-name`, {
        method: 'PUT',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ companyName: newCompanyName.trim() })
      })
      
      const data = await res.json()
      
      if (data.success) {
        setCompanyName(newCompanyName.trim())
        setMessage('Company name updated successfully!')
        setMessageType('success')
        // Reload page after 1 second to update title everywhere
        setTimeout(() => window.location.reload(), 1000)
      } else {
        setMessage(data.message || 'Failed to update company name')
        setMessageType('error')
      }
    } catch (err) {
      setMessage('Error updating company name')
      setMessageType('error')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    
    // Validation
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordMessage('All password fields are required')
      setPasswordMessageType('error')
      return
    }

    if (newPassword.length < 6) {
      setPasswordMessage('New password must be at least 6 characters long')
      setPasswordMessageType('error')
      return
    }

    if (newPassword !== confirmPassword) {
      setPasswordMessage('New password and confirmation do not match')
      setPasswordMessageType('error')
      return
    }

    setPasswordLoading(true)
    setPasswordMessage('')
    
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/api/settings/change-password`, {
        method: 'PUT',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ currentPassword, newPassword })
      })
      
      const data = await res.json()
      
      if (data.success) {
        setPasswordMessage('Password changed successfully!')
        setPasswordMessageType('success')
        // Clear form
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
      } else {
        setPasswordMessage(data.message || 'Failed to change password')
        setPasswordMessageType('error')
      }
    } catch (err) {
      setPasswordMessage('Error changing password')
      setPasswordMessageType('error')
      console.error(err)
    } finally {
      setPasswordLoading(false)
    }
  }

  return (
    <div>
      <h2 style={{ marginBottom: 24, fontSize: 24, fontWeight: 600 }}>Settings</h2>

      <div style={{ display: 'grid', gap: 24, maxWidth: 800 }}>
        {/* Company Settings Card */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ marginBottom: 16, fontSize: 18, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className='bx bx-store' style={{ fontSize: 24, color: '#2563eb' }}></i>
            Company Settings
          </h3>
          
          <form onSubmit={handleUpdateCompanyName}>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: '#374151' }}>
                Company Name / Dashboard Title
              </label>
              <input
                type="text"
                value={newCompanyName}
                onChange={(e) => setNewCompanyName(e.target.value)}
                placeholder="e.g., My Store Dashboard"
                style={{ 
                  width: '100%', 
                  padding: '10px 12px', 
                  border: '1px solid #d1d5db',
                  borderRadius: 6,
                  fontSize: 14
                }}
                disabled={loading}
              />
              <p style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>
                This will be displayed as the main title across the application
              </p>
            </div>

            {message && (
              <div style={{ 
                padding: '10px 12px', 
                borderRadius: 6,
                marginBottom: 12,
                backgroundColor: messageType === 'success' ? '#dcfce7' : '#fee2e2',
                color: messageType === 'success' ? '#166534' : '#991b1b',
                fontSize: 14
              }}>
                {message}
              </div>
            )}

            <button 
              type="submit" 
              disabled={loading || newCompanyName === companyName}
              style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 8,
                opacity: (loading || newCompanyName === companyName) ? 0.5 : 1
              }}
            >
              <i className='bx bx-save'></i>
              {loading ? 'Updating...' : 'Update Company Name'}
            </button>
          </form>
        </div>

        {/* Account Security Card */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ marginBottom: 16, fontSize: 18, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className='bx bx-lock-alt' style={{ fontSize: 24, color: '#2563eb' }}></i>
            Account Security
          </h3>
          
          <form onSubmit={handleChangePassword}>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: '#374151' }}>
                Current Password
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                style={{ 
                  width: '100%', 
                  padding: '10px 12px', 
                  border: '1px solid #d1d5db',
                  borderRadius: 6,
                  fontSize: 14
                }}
                disabled={passwordLoading}
              />
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: '#374151' }}>
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password (min 6 characters)"
                style={{ 
                  width: '100%', 
                  padding: '10px 12px', 
                  border: '1px solid #d1d5db',
                  borderRadius: 6,
                  fontSize: 14
                }}
                disabled={passwordLoading}
              />
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: '#374151' }}>
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                style={{ 
                  width: '100%', 
                  padding: '10px 12px', 
                  border: '1px solid #d1d5db',
                  borderRadius: 6,
                  fontSize: 14
                }}
                disabled={passwordLoading}
              />
            </div>

            {passwordMessage && (
              <div style={{ 
                padding: '10px 12px', 
                borderRadius: 6,
                marginBottom: 12,
                backgroundColor: passwordMessageType === 'success' ? '#dcfce7' : '#fee2e2',
                color: passwordMessageType === 'success' ? '#166534' : '#991b1b',
                fontSize: 14
              }}>
                {passwordMessage}
              </div>
            )}

            <button 
              type="submit" 
              disabled={passwordLoading}
              style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 8,
                opacity: passwordLoading ? 0.5 : 1,
                backgroundColor: '#10b981'
              }}
            >
              <i className='bx bx-key'></i>
              {passwordLoading ? 'Changing...' : 'Change Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
