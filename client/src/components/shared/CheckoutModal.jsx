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
      return
    }
    
    // Search for customer by name (case-insensitive partial match)
    const found = customers.find(c => 
      c && c.Name && c.Name.toLowerCase() === name.toLowerCase().trim()
    )
    
    if (found) {
      setCustomerInfo(found)
      setCustomerId(found.CustId)
    } else {
      setCustomerInfo(null)
      setCustomerId(null)
      setUseLoyaltyPoints(false)
      setPointsToUse(0)
    }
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
  const maxPoints = customerInfo ? Math.min(customerInfo.Points, Math.floor(subtotal * 10)) : 0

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
          <h2 style={{ margin: 0 }}>Checkout</h2>
          <button onClick={onClose} style={{ background: '#ef4444' }}>
            <i className='bx bx-x'></i>
          </button>
        </div>

        {/* Cart Summary */}
        <div style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 16, marginBottom: 12 }}>Cart Items</h3>
          <div style={{ maxHeight: 200, overflowY: 'auto', border: '1px solid #e5e7eb', borderRadius: 8, padding: 12 }}>
            {cart.map(item => (
              <div key={item.SKU} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, paddingBottom: 8, borderBottom: '1px solid #f3f4f6' }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{item.ItemName}</div>
                  <div style={{ fontSize: 12, color: '#6b7280' }}>
                    SKU: {item.SKU} × {item.quantity}
                  </div>
                </div>
                <div style={{ fontWeight: 600, color: '#2563eb' }}>
                  ${(item.price * item.quantity).toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Customer Details */}
        <div style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 16, marginBottom: 12 }}>Customer Details</h3>
          <input
            type="text"
            placeholder="Customer Name (optional for walk-in)"
            value={customerName}
            onChange={e => handleCustomerNameChange(e.target.value)}
            style={{ width: '100%', marginBottom: 12 }}
          />

          {customerInfo && (
            <div style={{ padding: 16, background: '#f0fdf4', border: '2px solid #86efac', borderRadius: 8, marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div>
                  <div style={{ fontWeight: 600, color: '#166534', fontSize: 16 }}>
                    ✓ Loyalty Customer Found
                  </div>
                  <div style={{ fontSize: 14, color: '#15803d', marginTop: 4 }}>
                    {customerInfo.Name}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 12, color: '#15803d' }}>Available Points</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: '#166534' }}>
                    {customerInfo.Points}
                  </div>
                </div>
              </div>

              {/* Use Loyalty Points Checkbox */}
              <label style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 10, 
                padding: 12,
                background: '#fff',
                borderRadius: 8,
                cursor: 'pointer',
                border: useLoyaltyPoints ? '2px solid #16a34a' : '2px solid #e5e7eb',
                transition: 'all 0.2s'
              }}>
                <input
                  type="checkbox"
                  checked={useLoyaltyPoints}
                  onChange={e => handleUseLoyaltyToggle(e.target.checked)}
                  style={{ width: 20, height: 20, cursor: 'pointer' }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>Use Loyalty Points</div>
                  <div style={{ fontSize: 12, color: '#6b7280' }}>
                    Redeem points for discount (max {maxPoints} points)
                  </div>
                </div>
              </label>

              {useLoyaltyPoints && (
                <div style={{ marginTop: 12, padding: 12, background: '#fff', borderRadius: 8 }}>
                  <label style={{ fontSize: 14, display: 'block', marginBottom: 6, fontWeight: 600 }}>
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
                    <div style={{ fontSize: 16, fontWeight: 700, color: '#16a34a' }}>
                      Discount: ${pointsDiscount.toFixed(2)}
                    </div>
                  </div>
                  <div style={{ fontSize: 12, color: '#6b7280', marginTop: 6 }}>
                    Remaining points after purchase: {customerInfo.Points - pointsToUse + Math.floor(total)}
                  </div>
                </div>
              )}
            </div>
          )}

          {customerName && !customerInfo && (
            <div style={{ padding: 12, background: '#fef3c7', border: '1px solid #fbbf24', borderRadius: 8, marginBottom: 12 }}>
              <div style={{ fontSize: 14, color: '#92400e' }}>
                <i className='bx bx-info-circle'></i> Customer not found in loyalty program. Sale will be recorded as walk-in.
              </div>
            </div>
          )}
        </div>

        {/* Payment Method */}
        <div style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 16, marginBottom: 12 }}>Payment Method</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            {['Cash', 'Card', 'UPI', 'Mobile Wallet'].map(method => (
              <button
                key={method}
                onClick={() => setPaymentMethod(method)}
                style={{
                  flex: 1,
                  background: paymentMethod === method ? '#2563eb' : '#f3f4f6',
                  color: paymentMethod === method ? '#fff' : '#1f2937',
                  border: paymentMethod === method ? 'none' : '1px solid #e5e7eb'
                }}
              >
                {method}
              </button>
            ))}
          </div>
        </div>

        {/* Total Summary */}
        <div style={{ marginBottom: 24, padding: 16, background: '#f9fafb', borderRadius: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span>Subtotal:</span>
            <span style={{ fontWeight: 600 }}>${subtotal.toFixed(2)}</span>
          </div>
          {pointsDiscount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, color: '#16a34a' }}>
              <span>Loyalty Discount:</span>
              <span style={{ fontWeight: 600 }}>-${pointsDiscount.toFixed(2)}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 12, borderTop: '2px solid #e5e7eb' }}>
            <span style={{ fontSize: 18, fontWeight: 700 }}>Total:</span>
            <span style={{ fontSize: 18, fontWeight: 700, color: '#2563eb' }}>${total.toFixed(2)}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={onClose} style={{ flex: 1, background: '#6b7280' }}>
            Cancel
          </button>
          <button 
            onClick={handleCheckout} 
            disabled={loading}
            style={{ flex: 1, background: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
          >
            <i className='bx bx-check-circle'></i>
            {loading ? 'Processing...' : `Complete Sale - $${total.toFixed(2)}`}
          </button>
        </div>
      </div>
    </div>
  )
}
