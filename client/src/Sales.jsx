import React, { useEffect, useState } from 'react'
import { getInventory, postSale } from './utils/api'
import { useAuth } from './auth'
import { useToast } from './ToastContext'
import CheckoutModal from './components/shared/CheckoutModal'

export default function Sales(){
  const [inventory, setInventory] = useState([])
  const [loading, setLoading] = useState(false)
  const [cart, setCart] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [showCheckout, setShowCheckout] = useState(false)
  const [showSearchResults, setShowSearchResults] = useState(false)
  const [companyName, setCompanyName] = useState('Sales Dashboard')
  const auth = useAuth()
  const toast = useToast()

  useEffect(()=>{
    async function load(){
      setLoading(true)
      try{
        const res = await getInventory(auth.token, { location: 'Store' })
        if (res) setInventory(res)
      }catch(e){
        console.error('Failed to load inventory', e)
      }finally{ setLoading(false) }
    }
    load()
  },[])

  // Fetch company name
  useEffect(() => {
    async function fetchCompanyName() {
      try {
        const res = await fetch('/api/company-name')
        const data = await res.json()
        if (data.success && data.companyName) {
          setCompanyName(data.companyName)
          document.title = `Point of Sale - ${data.companyName}`
        }
      } catch (err) {
        console.error('Failed to fetch company name:', err)
      }
    }
    fetchCompanyName()

    // Listen for company name changes
    const handleCompanyNameChange = (e) => {
      setCompanyName(e.detail.companyName)
      document.title = `POS - ${e.detail.companyName}`
    }
    window.addEventListener('companyNameChanged', handleCompanyNameChange)
    return () => window.removeEventListener('companyNameChanged', handleCompanyNameChange)
  }, [])

  // Search and filter inventory
  useEffect(() => {
    if (searchTerm.trim().length >= 2) {
      const filtered = inventory.filter(item =>
        item.SKU.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.ItemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.Category.toLowerCase().includes(searchTerm.toLowerCase())
      )
      setSearchResults(filtered)
      setShowSearchResults(true)
    } else {
      setSearchResults([])
      setShowSearchResults(false)
    }
  }, [searchTerm, inventory])

  function addToCart(item, qty){
    setCart(prev=>{
      const existing = prev.find(p=>p.SKU === item.SKU)
      if (existing) return prev.map(p=>p.SKU === item.SKU ? { ...p, quantity: p.quantity + qty } : p)
      return [{ SKU: item.SKU, ItemName: item.ItemName, price: item.Price, quantity: qty, Category: item.Category }, ...prev]
    })
    // Clear search after adding
    setSearchTerm('')
    setShowSearchResults(false)
    toast.showSuccess(`Added ${item.ItemName} to cart`)
  }

  function changeQty(sku, qty){
    if (qty <= 0) {
      removeFromCart(sku)
      return
    }
    setCart(prev=>prev.map(p=>p.SKU === sku ? { ...p, quantity: qty } : p))
  }

  function removeFromCart(sku){
    setCart(prev => prev.filter(p => p.SKU !== sku))
  }

  async function handleCheckoutConfirm(checkoutData) {
    const salePayload = {
      salesRepName: auth.user ? auth.user.name : 'Unknown',
      items: cart.map(c => ({
        SKU: c.SKU,
        quantity: c.quantity,
        price: c.price,
        ItemName: c.ItemName,
        Category: c.Category
      })),
      customerId: checkoutData.customerId,
      pointsApplied: checkoutData.pointsApplied,
      discount: checkoutData.discount,
      paymentMethod: checkoutData.paymentMethod
    }

    try {
      const res = await postSale(auth.token, salePayload)
      if (res && res.success) {
        toast.showSuccess(`Sale completed! Total: $${checkoutData.total.toFixed(2)}`)
        // Refresh inventory
        const updated = await getInventory(auth.token, { location: 'Store' })
        if (updated) setInventory(updated)
        setCart([])
        setShowCheckout(false)
      }
    } catch (e) {
      toast.showError('Sale failed: ' + (e.message || e))
      throw e // Re-throw so checkout modal can handle it
    }
  }

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', width: '100%' }}>
      {/* Header */}
      <div style={{ background: 'var(--card-bg)', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', position: 'sticky', top: 0, zIndex: 10, width: '100%', borderBottom: '1px solid var(--border)' }}>
        <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <i className='bx bx-store-alt'></i>
              {companyName}
            </h1>
            <p style={{ margin: '4px 0 0 0', fontSize: 14, color: 'var(--text-secondary)' }}>
              Sales Rep: <strong style={{ color: 'var(--text-primary)' }}>{auth.user?.name || 'Unknown'}</strong>
            </p>
          </div>
          <button 
            onClick={() => auth.logout()}
            style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--danger)' }}
          >
            <i className='bx bx-log-out'></i>
            Logout
          </button>
        </div>
      </div>

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 20px' }}>
        {/* Search Bar - Primary Focus */}
        <div className="card" style={{ marginBottom: 24, padding: 20 }}>
          <div style={{ position: 'relative' }}>
            <i className='bx bx-search' style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', fontSize: 24, color: 'var(--text-muted)' }}></i>
            <input
              type="text"
              placeholder="Search products by SKU, name, or category..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              style={{ 
                width: '100%', 
                paddingLeft: 52, 
                fontSize: 18, 
                height: 56,
                border: '2px solid var(--border)',
                borderRadius: 12,
                background: 'var(--input-bg)',
                color: 'var(--text-primary)'
              }}
              autoFocus
            />
            {searchTerm && (
              <button
                onClick={() => { setSearchTerm(''); setShowSearchResults(false) }}
                style={{ 
                  position: 'absolute', 
                  right: 12, 
                  top: '50%', 
                  transform: 'translateY(-50%)',
                  background: 'var(--hover-bg)',
                  color: 'var(--text-secondary)',
                  padding: '8px 12px'
                }}
              >
                <i className='bx bx-x'></i>
              </button>
            )}
          </div>

          {/* Search Results Dropdown */}
          {showSearchResults && (
            <div style={{ 
              marginTop: 12, 
              background: 'var(--card-bg)', 
              border: '2px solid var(--border)', 
              borderRadius: 12, 
              maxHeight: 400, 
              overflowY: 'auto',
              boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
            }}>
              {searchResults.length === 0 && (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
                  <i className='bx bx-search-alt' style={{ fontSize: 32 }}></i>
                  <div style={{ marginTop: 8 }}>No products found</div>
                </div>
              )}
              {searchResults.map(item => (
                <div
                  key={item.SKU}
                  onClick={() => addToCart(item, 1)}
                  style={{
                    padding: '16px 20px',
                    borderBottom: '1px solid var(--border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    cursor: 'pointer',
                    transition: 'background 0.2s'
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--hover-bg)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'var(--card-bg)'}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 4, color: 'var(--text-primary)' }}>{item.ItemName}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                      <span style={{ fontFamily: 'monospace', background: 'var(--hover-bg)', padding: '2px 8px', borderRadius: 4, marginRight: 8 }}>
                        {item.SKU}
                      </span>
                      {item.Category}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--primary)' }}>
                        ﷼{item.Price.toFixed(2)}
                      </div>
                      <div style={{ fontSize: 12, color: item.Count > 10 ? 'var(--success)' : item.Count > 0 ? 'var(--warning)' : 'var(--danger)' }}>
                        Stock: {item.Count}
                      </div>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); addToCart(item, 1) }}
                      disabled={item.Count <= 0}
                      style={{
                        padding: '8px 16px',
                        background: item.Count > 0 ? 'var(--success)' : 'var(--text-muted)',
                        cursor: item.Count > 0 ? 'pointer' : 'not-allowed'
                      }}
                    >
                      <i className='bx bx-plus'></i> Add
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Shopping Cart */}
        <div className="card" style={{ padding: 0 }}>
          <div style={{ padding: 20, background: 'var(--primary)', color: '#fff', borderRadius: '12px 12px 0 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>
                <i className='bx bx-cart'></i> Shopping Cart
              </h3>
              <div style={{ fontSize: 16, background: 'rgba(255,255,255,0.2)', padding: '4px 12px', borderRadius: 20 }}>
                {totalItems} {totalItems === 1 ? 'item' : 'items'}
              </div>
            </div>
          </div>

          <div style={{ padding: 20, minHeight: 200 }}>
            {cart.length === 0 && (
              <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>
                <i className='bx bx-cart-alt' style={{ fontSize: 64 }}></i>
                <div style={{ marginTop: 12, fontSize: 18 }}>Cart is empty</div>
                <div style={{ fontSize: 14, marginTop: 4 }}>Search and add items to get started</div>
              </div>
            )}
            {cart.map(item => (
              <div key={item.SKU} style={{ marginBottom: 16, paddingBottom: 16, borderBottom: '2px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 4, color: 'var(--text-primary)' }}>{item.ItemName}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                      <span style={{ fontFamily: 'monospace', background: 'var(--hover-bg)', padding: '2px 8px', borderRadius: 4 }}>
                        {item.SKU}
                      </span>
                    </div>
                    <div style={{ fontSize: 14, color: 'var(--primary)', marginTop: 4, fontWeight: 600 }}>
                      ﷼{item.price.toFixed(2)} each
                    </div>
                  </div>
                  <button
                    onClick={() => removeFromCart(item.SKU)}
                    style={{ background: 'var(--stat-error-bg)', color: 'var(--danger)', padding: '6px 10px', fontSize: 14 }}
                  >
                    <i className='bx bx-trash'></i>
                  </button>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', border: '2px solid var(--border)', borderRadius: 8, background: 'var(--hover-bg)' }}>
                    <button
                      onClick={() => changeQty(item.SKU, item.quantity - 1)}
                      style={{ padding: '8px 12px', background: 'transparent', border: 'none', borderRight: '2px solid var(--border)', color: 'var(--text-secondary)' }}
                    >
                      <i className='bx bx-minus' style={{ fontSize: 18 }}></i>
                    </button>
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={e => changeQty(item.SKU, parseInt(e.target.value) || 1)}
                      min="1"
                      style={{ width: 70, textAlign: 'center', border: 'none', background: 'transparent', padding: '8px', fontSize: 16, fontWeight: 600, color: 'var(--text-primary)' }}
                    />
                    <button
                      onClick={() => changeQty(item.SKU, item.quantity + 1)}
                      style={{ padding: '8px 12px', background: 'transparent', border: 'none', borderLeft: '2px solid var(--border)', color: 'var(--text-secondary)' }}
                    >
                      <i className='bx bx-plus' style={{ fontSize: 18 }}></i>
                    </button>
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--primary)' }}>
                    ﷼{(item.price * item.quantity).toFixed(2)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {cart.length > 0 && (
            <>
              <div style={{ padding: 20, background: 'var(--hover-bg)', borderTop: '2px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <span style={{ fontSize: 20, fontWeight: 600, color: 'var(--text-primary)' }}>Subtotal:</span>
                  <span style={{ fontSize: 28, fontWeight: 700, color: 'var(--primary)' }}>﷼{cartTotal.toFixed(2)}</span>
                </div>
                <button
                  onClick={() => setShowCheckout(true)}
                  style={{
                    width: '100%',
                    background: 'var(--success)',
                    fontSize: 18,
                    fontWeight: 700,
                    padding: '16px 24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    borderRadius: 10
                  }}
                >
                  <i className='bx bx-check-circle' style={{ fontSize: 24 }}></i>
                  Proceed to Checkout
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {showCheckout && (
        <CheckoutModal
          cart={cart}
          onClose={() => setShowCheckout(false)}
          onConfirm={handleCheckoutConfirm}
          token={auth.token}
        />
      )}
    </div>
  )
}
