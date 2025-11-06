import { useState, useEffect } from 'react';

function Settings() {
  const [companyName, setCompanyName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState(''); // 'success' or 'error'

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    fetchSettings();
    document.title = 'Settings';
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/company-name');
      const data = await res.json();
      if (data.success) {
        setCompanyName(data.companyName || 'Sales Dashboard');
      }
    } catch (err) {
      console.error('Failed to fetch settings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateCompanyName = async (e) => {
    e.preventDefault();
    if (!companyName.trim()) {
      setMessage('Company name cannot be empty');
      setMessageType('error');
      return;
    }

    setSaving(true);
    setMessage('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ companyName: companyName.trim() })
      });
      const data = await res.json();
      if (data.success) {
        setMessage('Company name updated successfully! Refresh the page to see changes.');
        setMessageType('success');
        // Dispatch custom event to notify navbar
        window.dispatchEvent(new CustomEvent('companyNameChanged', { detail: { companyName: companyName.trim() } }));
      } else {
        setMessage(data.message || 'Failed to update company name');
        setMessageType('error');
      }
    } catch (err) {
      console.error('Failed to update company name:', err);
      setMessage('Failed to update company name');
      setMessageType('error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangeCredentials = async (e) => {
    e.preventDefault();
    
    if (!currentPassword) {
      setMessage('Current password is required');
      setMessageType('error');
      return;
    }

    if (newPassword && newPassword !== confirmPassword) {
      setMessage('New passwords do not match');
      setMessageType('error');
      return;
    }

    if (newPassword && newPassword.length < 6) {
      setMessage('New password must be at least 6 characters');
      setMessageType('error');
      return;
    }

    if (newUsername && newUsername.trim().length < 3) {
      setMessage('New username must be at least 3 characters');
      setMessageType('error');
      return;
    }

    if (!newPassword && !newUsername) {
      setMessage('Please enter a new password or username');
      setMessageType('error');
      return;
    }

    setChangingPassword(true);
    setMessage('');
    try {
      const token = localStorage.getItem('token');
      const body = { currentPassword };
      if (newPassword) body.newPassword = newPassword;
      if (newUsername && newUsername.trim()) body.newUsername = newUsername.trim();

      const res = await fetch('/api/change-password', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (data.success) {
        setMessage(data.message + ' You will need to login again with your new credentials.');
        setMessageType('success');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setNewUsername('');
        
        // Logout after 3 seconds
        setTimeout(() => {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/';
        }, 3000);
      } else {
        setMessage(data.message || 'Failed to update credentials');
        setMessageType('error');
      }
    } catch (err) {
      console.error('Failed to update credentials:', err);
      setMessage('Failed to update credentials');
      setMessageType('error');
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '40px 20px' }}>
        <div className="card">
          <p>Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
      <h1 style={{ marginBottom: '24px', fontSize: '28px', fontWeight: '700', color: '#1e293b' }}>Settings</h1>

      {message && (
        <div className={`alert ${messageType === 'success' ? 'alert-success' : 'alert-error'}`} style={{
          padding: '12px 16px',
          marginBottom: '20px',
          borderRadius: '8px',
          backgroundColor: messageType === 'success' ? '#d4edda' : '#f8d7da',
          color: messageType === 'success' ? '#155724' : '#721c24',
          border: `1px solid ${messageType === 'success' ? '#c3e6cb' : '#f5c6cb'}`
        }}>
          {message}
        </div>
      )}

      {/* Company Name Settings */}
      <div className="card" style={{ marginBottom: '24px', padding: '24px' }}>
        <h2 style={{ marginTop: 0, marginBottom: '20px', fontSize: '20px', fontWeight: '600', color: '#1e293b' }}>Company Settings</h2>
        <form onSubmit={handleUpdateCompanyName}>
          <div className="form-group" style={{ marginBottom: '20px' }}>
            <label htmlFor="companyName" style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '14px', color: '#374151' }}>
              Company Name
            </label>
            <input
              type="text"
              id="companyName"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Enter your company name"
              required
              style={{ 
                width: '100%', 
                padding: '10px 12px',
                fontSize: '14px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                outline: 'none',
                transition: 'border-color 0.2s'
              }}
              onFocus={(e) => e.target.style.borderColor = '#2563eb'}
              onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
            />
            <small style={{ display: 'block', marginTop: '8px', color: '#6b7280', fontSize: '13px' }}>
              This name will appear in the navigation bar and page titles
            </small>
          </div>
          <button 
            type="submit" 
            className="btn btn-primary" 
            disabled={saving}
            style={{
              padding: '10px 20px',
              fontSize: '14px',
              fontWeight: '600',
              opacity: saving ? 0.6 : 1,
              cursor: saving ? 'not-allowed' : 'pointer'
            }}
          >
            {saving ? 'Saving...' : 'Update Company Name'}
          </button>
        </form>
      </div>

      {/* Admin Credentials */}
      <div className="card" style={{ padding: '24px' }}>
        <h2 style={{ marginTop: 0, marginBottom: '20px', fontSize: '20px', fontWeight: '600', color: '#1e293b' }}>Admin Credentials</h2>
        <form onSubmit={handleChangeCredentials}>
          <div className="form-group" style={{ marginBottom: '20px' }}>
            <label htmlFor="currentPassword" style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '14px', color: '#374151' }}>
              Current Password *
            </label>
            <input
              type="password"
              id="currentPassword"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              required
              style={{ 
                width: '100%', 
                padding: '10px 12px',
                fontSize: '14px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                outline: 'none'
              }}
              onFocus={(e) => e.target.style.borderColor = '#2563eb'}
              onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
            />
          </div>

          <div className="form-group" style={{ marginBottom: '20px' }}>
            <label htmlFor="newUsername" style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '14px', color: '#374151' }}>
              New Username (optional)
            </label>
            <input
              type="text"
              id="newUsername"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              placeholder="Leave blank to keep current username"
              style={{ 
                width: '100%', 
                padding: '10px 12px',
                fontSize: '14px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                outline: 'none'
              }}
              onFocus={(e) => e.target.style.borderColor = '#2563eb'}
              onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
            />
          </div>

          <div className="form-group" style={{ marginBottom: '20px' }}>
            <label htmlFor="newPassword" style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '14px', color: '#374151' }}>
              New Password (optional)
            </label>
            <input
              type="password"
              id="newPassword"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Leave blank to keep current password"
              style={{ 
                width: '100%', 
                padding: '10px 12px',
                fontSize: '14px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                outline: 'none'
              }}
              onFocus={(e) => e.target.style.borderColor = '#2563eb'}
              onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
            />
            <small style={{ display: 'block', marginTop: '8px', color: '#6b7280', fontSize: '13px' }}>
              Minimum 6 characters
            </small>
          </div>

          {newPassword && (
            <div className="form-group" style={{ marginBottom: '20px' }}>
              <label htmlFor="confirmPassword" style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '14px', color: '#374151' }}>
                Confirm New Password
              </label>
              <input
                type="password"
                id="confirmPassword"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                required
                style={{ 
                  width: '100%', 
                  padding: '10px 12px',
                  fontSize: '14px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  outline: 'none'
                }}
                onFocus={(e) => e.target.style.borderColor = '#2563eb'}
                onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
              />
            </div>
          )}

          <button 
            type="submit" 
            className="btn btn-primary" 
            disabled={changingPassword}
            style={{
              padding: '10px 20px',
              fontSize: '14px',
              fontWeight: '600',
              opacity: changingPassword ? 0.6 : 1,
              cursor: changingPassword ? 'not-allowed' : 'pointer'
            }}
          >
            {changingPassword ? 'Updating...' : 'Update Credentials'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Settings;
