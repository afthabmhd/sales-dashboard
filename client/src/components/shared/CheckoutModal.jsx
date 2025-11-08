import React, { useState, useEffect } from 'react'
import { getCustomers } from '../../utils/api'

export default function CheckoutModal({ cart, onClose, onConfirm, token }) {
  const [paymentMethod, setPaymentMethod] = useState('Cash')
  const [customerName, setCustomerName] = useState('')
  const [customerId, setCustomerId] = useState(null)
  const [useLoyaltyPoints, setUseLoyaltyPoints] = useState(false)
  const [pointsToUse, setPointsToUse] = useState(0)
  const [customers, setCustomers] = useState([])
  const [customerInfo, setCustomerInfo] = useState(null)
  const [loading, setLoading] = useState(false)
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false)
  const [filteredCustomers, setFilteredCustomers] = useState([])

  useEffect(() => {
    loadCustomers()
  }, [])

  async function loadCustomers() {
    try {
      const res = await getCustomers(token)
      if (res) setCustomers(res)
    } catch (e) {
      console.error('Failed to load customers', e)
    }
  }

  function handleCustomerNameChange(name) {
    setCustomerName(name)
    
    if (!name || !name.trim()) {
      setCustomerInfo(null)
      setCustomerId(null)
      setUseLoyaltyPoints(false)
      setPointsToUse(0)
      setFilteredCustomers([])
      setShowCustomerDropdown(false)
      return
    }
    
    // Filter customers by name (case-insensitive partial match)
    const searchTerm = name.toLowerCase().trim()
    
    const matches = customers.filter(c => {
      if (!c) return false
      // API returns lowercase field names: name, phone, email, etc.
      const customerName = c.name || c.Name || ''
      return customerName.toLowerCase().includes(searchTerm)
    })
    
    setFilteredCustomers(matches)
    setShowCustomerDropdown(matches.length > 0 && !customerInfo)
    
    // Check for exact match
    const exactMatch = customers.find(c => {
      if (!c) return false
      const customerName = c.name || c.Name || ''
      return customerName.toLowerCase() === searchTerm
    })
    
    if (exactMatch) {
      setCustomerInfo(exactMatch)
      setCustomerId(exactMatch.custId || exactMatch.CustId)
      setShowCustomerDropdown(false)
    } else {
      setCustomerInfo(null)
      setCustomerId(null)
      setUseLoyaltyPoints(false)
      setPointsToUse(0)
    }
  }

  function selectCustomer(customer) {
    setCustomerName(customer.name || customer.Name)
    setCustomerInfo(customer)
    setCustomerId(customer.custId || customer.CustId)
    setShowCustomerDropdown(false)
    setFilteredCustomers([])
  }

  function handleUseLoyaltyToggle(checked) {
    setUseLoyaltyPoints(checked)
    if (!checked) {
      setPointsToUse(0)
    } else if (customerInfo) {
      // Auto-set to use all available points (up to max)
      setPointsToUse(maxPoints)
    }
  }

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  const pointsDiscount = useLoyaltyPoints ? pointsToUse * 0.1 : 0 // 1 point = $0.10
  const total = subtotal - pointsDiscount
  const maxPoints = customerInfo ? Math.min(customerInfo.loyaltyPoints || customerInfo.Points || 0, Math.floor(subtotal * 10)) : 0

  async function handleCheckout() {
    if (total <= 0) {
      alert('Invalid total amount')
      return
    }

    setLoading(true)
    await onConfirm({
      paymentMethod,
      customerId,
      customerName: customerName || 'Walk-in Customer',
      pointsApplied: useLoyaltyPoints ? pointsToUse : 0,
      discount: pointsDiscount,
      total
    })
    setLoading(false)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 600 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h2 style={{ margin: 0, color: 'var(--text-primary)' }}>Checkout</h2>
          <button onClick={onClose} style={{ background: 'var(--danger)' }}>
            <i className='bx bx-x'></i>
          </button>
        </div>

        {/* Cart Summary */}
        <div style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 16, marginBottom: 12, color: 'var(--text-primary)' }}>Cart Items</h3>
          <div style={{ maxHeight: 200, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8, padding: 12, background: 'var(--hover-bg)' }}>
            {cart.map(item => (
              <div key={item.SKU} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, paddingBottom: 8, borderBottom: '1px solid var(--border)' }}>
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.ItemName}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    SKU: {item.SKU} × {item.quantity}
                  </div>
                </div>
                <div style={{ fontWeight: 600, color: 'var(--primary)' }}>
                  ${(item.price * item.quantity).toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Customer Details */}
        <div style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 16, marginBottom: 12, color: 'var(--text-primary)' }}>Customer Details</h3>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="Customer Name (optional for walk-in)"
              value={customerName}
              onChange={e => handleCustomerNameChange(e.target.value)}
              onFocus={() => {
                if (filteredCustomers.length > 0) setShowCustomerDropdown(true)
              }}
              style={{ width: '100%', marginBottom: 0 }}
            />
            
            {/* Customer Dropdown */}
            {showCustomerDropdown && filteredCustomers.length > 0 && (
              <div style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                right: 0,
                background: 'var(--card-bg)',
                border: '2px solid var(--border)',
                borderTop: 'none',
                borderRadius: '0 0 8px 8px',
                maxHeight: 200,
                overflowY: 'auto',
                zIndex: 1000,
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
              }}>
                {filteredCustomers.map(customer => (
                  <div
                    key={customer.custId || customer.CustId}
                    onClick={() => selectCustomer(customer)}
                    style={{
                      padding: '12px 16px',
                      cursor: 'pointer',
                      borderBottom: '1px solid var(--border)',
                      transition: 'background 0.2s'
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--hover-bg)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'var(--card-bg)'}
                  >
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
                      {customer.name || customer.Name}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {(customer.phone || customer.Phone) && <span>{customer.phone || customer.Phone}</span>}
                      {(customer.phone || customer.Phone) && (customer.email || customer.Email) && <span> • </span>}
                      {(customer.email || customer.Email) && <span>{customer.email || customer.Email}</span>}
                      <span style={{ marginLeft: 8, color: 'var(--success)', fontWeight: 600 }}>
                        {customer.loyaltyPoints || customer.Points || 0} points
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {customerInfo && (
            <div style={{ padding: 16, background: 'var(--stat-success-bg)', border: '2px solid var(--success)', borderRadius: 8, marginBottom: 12, marginTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--stat-success-text)', fontSize: 16 }}>
                    ✓ Loyalty Customer Found
                  </div>
                  <div style={{ fontSize: 14, color: 'var(--stat-success-text)', marginTop: 4 }}>
                    {customerInfo.name || customerInfo.Name}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 12, color: 'var(--stat-success-text)' }}>Available Points</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--stat-success-text)' }}>
                    {customerInfo.loyaltyPoints || customerInfo.Points || 0}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--stat-success-text)', marginTop: 2 }}>
                    = ﷼{((customerInfo.loyaltyPoints || customerInfo.Points || 0) * 0.1).toFixed(2)} value
                  </div>
                </div>
              </div>

              {/* Loyalty Program Info */}
              <div style={{ 
                padding: 10, 
                background: 'var(--card-bg)', 
                borderRadius: 6, 
                marginBottom: 12,
                fontSize: 12,
                color: 'var(--text-secondary)'
              }}>
                <div style={{ fontWeight: 600, marginBottom: 4, color: 'var(--text-primary)' }}>💎 Loyalty Program:</div>
                <div>• Earn: 1 point per ﷼1 spent</div>
                <div>• Redeem: 10 points = ﷼1 discount</div>
                <div style={{ marginTop: 4, color: 'var(--success)', fontWeight: 600 }}>
                  This purchase will earn {Math.floor(total)} points!
                </div>
              </div>

              {/* Use Loyalty Points Checkbox */}
              <label style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 10, 
                padding: 12,
                background: 'var(--card-bg)',
                borderRadius: 8,
                cursor: 'pointer',
                border: useLoyaltyPoints ? '2px solid var(--success)' : '2px solid var(--border)',
                transition: 'all 0.2s'
              }}>
                <input
                  type="checkbox"
                  checked={useLoyaltyPoints}
                  onChange={e => handleUseLoyaltyToggle(e.target.checked)}
                  style={{ width: 20, height: 20, cursor: 'pointer' }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--text-primary)' }}>Use Loyalty Points</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    Redeem up to {maxPoints} points (﷼{(maxPoints * 0.1).toFixed(2)} discount)
                  </div>
                </div>
              </label>

              {useLoyaltyPoints && (
                <div style={{ marginTop: 12, padding: 12, background: 'var(--card-bg)', borderRadius: 8 }}>
                  <label style={{ fontSize: 14, display: 'block', marginBottom: 6, fontWeight: 600, color: 'var(--text-primary)' }}>
                    Points to Use:
                  </label>
                  <input
                    type="range"
                    min="0"
                    max={maxPoints}
                    value={pointsToUse}
                    onChange={e => setPointsToUse(parseInt(e.target.value))}
                    style={{ width: '100%', marginBottom: 8 }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <input
                      type="number"
                      min="0"
                      max={maxPoints}
                      value={pointsToUse}
                      onChange={e => setPointsToUse(Math.min(maxPoints, Math.max(0, parseInt(e.target.value) || 0)))}
                      style={{ width: 100, textAlign: 'center' }}
                    />
                    <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--success)' }}>
                      Discount: ﷼{pointsDiscount.toFixed(2)}
                    </div>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>
                    After purchase: {(customerInfo.loyaltyPoints || customerInfo.Points || 0) - pointsToUse + Math.floor(total)} points (used {pointsToUse}, earned {Math.floor(total)})
                  </div>
                </div>
              )}
            </div>
          )}

          {customerName && !customerInfo && (
            <div style={{ padding: 12, background: 'var(--stat-warning-bg)', border: '1px solid var(--warning)', borderRadius: 8, marginBottom: 12, marginTop: 12 }}>
              <div style={{ fontSize: 14, color: 'var(--stat-warning-text)' }}>
                ⚠ New customer - will be added to loyalty program
              </div>
            </div>
          )}
        </div>

        {/* Payment Method */}
        <div style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 16, marginBottom: 12, color: 'var(--text-primary)' }}>Payment Method</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            {['Cash', 'Card', 'UPI', 'Mobile Wallet'].map(method => (
              <button
                key={method}
                onClick={() => setPaymentMethod(method)}
                style={{
                  flex: 1,
                  background: paymentMethod === method ? 'var(--primary)' : 'var(--hover-bg)',
                  color: paymentMethod === method ? '#fff' : 'var(--text-primary)',
                  border: paymentMethod === method ? 'none' : '1px solid var(--border)'
                }}
              >
                {method}
              </button>
            ))}
          </div>
        </div>

        {/* Total Summary */}
        <div style={{ marginBottom: 24, padding: 16, background: 'var(--hover-bg)', borderRadius: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, color: 'var(--text-primary)' }}>
            <span>Subtotal:</span>
            <span style={{ fontWeight: 600 }}>﷼{subtotal.toFixed(2)}</span>
          </div>
          {pointsDiscount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', color: 'var(--success)' }}>
              <span>Loyalty Discount:</span>
              <span style={{ fontWeight: 600 }}>-﷼{pointsDiscount.toFixed(2)}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0', borderTop: '2px solid var(--border)' }}>
            <span style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>Total:</span>
            <span style={{ fontSize: 18, fontWeight: 700, color: 'var(--primary)' }}>﷼{total.toFixed(2)}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={onClose} style={{ flex: 1, background: 'var(--text-muted)' }}>
            Cancel
          </button>
          <button 
            onClick={handleCheckout} 
            disabled={loading}
            style={{ flex: 1, background: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
          >
            <i className='bx bx-check-circle'></i>
            {loading ? 'Processing...' : `Complete Sale - ﷼${total.toFixed(2)}`}
          </button>
        </div>
      </div>
    </div>
  )
}
