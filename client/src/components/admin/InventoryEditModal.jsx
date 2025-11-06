import React, { useState } from 'react'
import Modal from '../shared/Modal'
import { updateInventory } from '../../utils/api'
import { useAuth } from '../../auth'
import { useToast } from '../../ToastContext'

export default function InventoryEditModal({ initial, onClose, onSaved }){
  const [form, setForm] = useState({ ...initial })
  const [loading, setLoading] = useState(false)
  const auth = useAuth()
  const toast = useToast()

  function change(k,v){ setForm(prev=>({ ...prev, [k]: v })) }

  async function save(e){
    e.preventDefault()
    setLoading(true)
    try{
      const payload = {
        ItemName: form.ItemName,
        Category: form.Category,
        Count: parseInt(form.Count,10) || 0,
        Location: form.Location,
        Price: parseFloat(form.Price) || 0,
        SupplierName: form.SupplierName
      }
      await updateInventory(auth.token, initial.SKU, payload)
      if (onSaved) onSaved()
      onClose()
    }catch(err){
      toast.showError('Failed to update inventory: ' + (err.message || err))
    }finally{ setLoading(false) }
  }

  return (
    <Modal title={`Edit ${initial.SKU}`} onClose={onClose}>
      <form onSubmit={save}>
        <div className="grid-2" style={{marginBottom:'20px'}}>
          <div>
            <label style={{display:'block', marginBottom:'6px', fontWeight:500, fontSize:14}}>
              Item Name
            </label>
            <input 
              value={form.ItemName} 
              onChange={e=>change('ItemName', e.target.value)}
              style={{width:'100%', padding:'8px 12px', fontSize:14, borderRadius:6, border:'1px solid #d1d5db'}}
              required
            />
          </div>
          <div>
            <label style={{display:'block', marginBottom:'6px', fontWeight:500, fontSize:14}}>
              Category
            </label>
            <input 
              value={form.Category} 
              onChange={e=>change('Category', e.target.value)}
              style={{width:'100%', padding:'8px 12px', fontSize:14, borderRadius:6, border:'1px solid #d1d5db'}}
              required
            />
          </div>
          <div>
            <label style={{display:'block', marginBottom:'6px', fontWeight:500, fontSize:14}}>
              Count
            </label>
            <input 
              type="number" 
              value={form.Count} 
              onChange={e=>change('Count', e.target.value)}
              style={{width:'100%', padding:'8px 12px', fontSize:14, borderRadius:6, border:'1px solid #d1d5db'}}
              required
              min="0"
            />
          </div>
          <div>
            <label style={{display:'block', marginBottom:'6px', fontWeight:500, fontSize:14}}>
              Location
            </label>
            <select 
              value={form.Location} 
              onChange={e=>change('Location', e.target.value)}
              style={{width:'100%', padding:'8px 12px', fontSize:14, borderRadius:6, border:'1px solid #d1d5db', background:'#fff'}}
              required
            >
              <option>Store</option>
              <option>Warehouse</option>
            </select>
          </div>
          <div>
            <label style={{display:'block', marginBottom:'6px', fontWeight:500, fontSize:14}}>
              Price ($)
            </label>
            <input 
              type="number" 
              step="0.01" 
              value={form.Price} 
              onChange={e=>change('Price', e.target.value)}
              style={{width:'100%', padding:'8px 12px', fontSize:14, borderRadius:6, border:'1px solid #d1d5db'}}
              required
              min="0"
            />
          </div>
          <div>
            <label style={{display:'block', marginBottom:'6px', fontWeight:500, fontSize:14}}>
              Supplier
            </label>
            <input 
              value={form.SupplierName} 
              onChange={e=>change('SupplierName', e.target.value)}
              style={{width:'100%', padding:'8px 12px', fontSize:14, borderRadius:6, border:'1px solid #d1d5db'}}
              required
            />
          </div>
        </div>
        <div style={{display:'flex', gap:8, justifyContent:'flex-end', flexWrap:'wrap'}}>
          <button 
            type="button" 
            onClick={onClose}
            style={{
              padding:'10px 20px',
              background:'#f3f4f6',
              border:'none',
              borderRadius:6,
              cursor:'pointer',
              fontSize:14,
              fontWeight:500
            }}
          >
            Cancel
          </button>
          <button 
            type="submit" 
            disabled={loading}
            style={{
              padding:'10px 20px',
              background: loading ? '#9ca3af' : '#2563eb',
              color:'#fff',
              border:'none',
              borderRadius:6,
              cursor: loading ? 'not-allowed' : 'pointer',
              fontSize:14,
              fontWeight:500
            }}
          >
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
