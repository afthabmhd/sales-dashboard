import React, { useEffect, useState } from 'react'
import DataTable from '../shared/DataTable'
import TabNav from '../shared/TabNav'
import Modal from '../shared/Modal'
import InventoryEditModal from './InventoryEditModal'
import { getInventory, postPurchaseStock, deleteInventory, updateInventory } from '../../utils/api'
import { useAuth } from '../../auth'
import { useToast } from '../../ToastContext'

export default function InventoryView(){
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [editing, setEditing] = useState(null)
  const [activeTab, setActiveTab] = useState('general')
  const [showAddModal, setShowAddModal] = useState(false)
  const [supplierIsNew, setSupplierIsNew] = useState(false)
  const [migrateModal, setMigrateModal] = useState(null)
  const [migrateQty, setMigrateQty] = useState('')

  const auth = useAuth()
  const toast = useToast()

  useEffect(()=>{
    loadInventory()
  },[])

  async function loadInventory(){
    setLoading(true)
    try{
      const res = await getInventory(auth.token)
      if (res) {
        // Normalize numeric fields to ensure correct filtering/threshold comparisons
        const normalized = res.map(r => ({
          ...r,
          Count: typeof r.Count === 'number' ? r.Count : parseInt(r.Count, 10) || 0,
          Price: typeof r.Price === 'number' ? r.Price : parseFloat(r.Price) || 0,
          Cost: typeof r.Cost === 'number' ? r.Cost : parseFloat(r.Cost) || 0,
          AmountPaid: typeof r.AmountPaid === 'number' ? r.AmountPaid : parseFloat(r.AmountPaid) || 0
        }))
        setItems(normalized)
      }
    }catch(err){
      console.error('Failed to load inventory', err)
      toast.showError('Failed to load inventory')
    }finally{ setLoading(false) }
  }

  async function handleAdd(e){
    e.preventDefault()
    const f = e.target
    const payload = {
      SKU: f.sku.value.trim(),
      Category: f.category.value.trim() || 'General',
      ItemName: f.itemname.value.trim(),
      Count: parseInt(f.count.value,10) || 0,
      Location: f.location.value,
      SupplierName: (f.supplierSelect && f.supplierSelect.value === '__new__')
        ? (f.supplierNew && f.supplierNew.value.trim()) || 'Unknown'
        : (f.supplierSelect && f.supplierSelect.value) || 'Unknown',
      Cost: parseFloat(f.cost.value) || 0,
      AmountPaid: parseFloat(f.amountPaid.value) || 0,
      Price: parseFloat(f.price.value) || 0
    }
    try{
      const res = await postPurchaseStock(auth.token, payload)
      if (res && res.success) {
        await loadInventory()
        f.reset()
        setShowAddModal(false)
        setSupplierIsNew(false)
        toast.showSuccess('Stock added')
      }
    }catch(err){
      toast.showError('Failed to add stock: ' + (err.message || err))
    }
  }

  async function handleDelete(sku){
    if (!confirm('Delete inventory SKU ' + sku + '?')) return
    try{
      await deleteInventory(auth.token, sku)
      setItems(prev => prev.filter(i => i.SKU !== sku))
      toast.showSuccess('Inventory deleted')
    }catch(e){
      toast.showError('Failed to delete inventory: ' + (e.message || e))
    }
  }

  async function handleMigrate(sku){
    const item = items.find(i => i.SKU === sku && i.Location === 'Warehouse')
    if (!item) return
    setMigrateModal(item)
    setMigrateQty('')
  }

  async function confirmMigrate(){
    if (!migrateModal) return
    const qty = parseInt(migrateQty, 10)
    if (!qty || qty <= 0) { 
      toast.showError('Enter a valid quantity')
      return 
    }
    if (qty > migrateModal.Count) { 
      toast.showError('Not enough stock in warehouse')
      return 
    }
    
    try{
      // Decrease warehouse count
      await updateInventory(auth.token, migrateModal.SKU, { Count: migrateModal.Count - qty, Location: 'Warehouse' })
      // Check if SKU exists in Store
      const storeItem = items.find(i => i.SKU === migrateModal.SKU && i.Location === 'Store')
      if (storeItem) {
        await updateInventory(auth.token, migrateModal.SKU, { Count: storeItem.Count + qty, Location: 'Store' })
      } else {
        // Create new Store entry
        await postPurchaseStock(auth.token, {
          SKU: migrateModal.SKU,
          Category: migrateModal.Category,
          ItemName: migrateModal.ItemName,
          Count: qty,
          Location: 'Store',
          SupplierName: migrateModal.SupplierName,
          Cost: 0,
          AmountPaid: 0,
          Price: migrateModal.Price || 0
        })
      }
      await loadInventory()
      toast.showSuccess(`Migrated ${qty} units to Store`)
      setMigrateModal(null)
      setMigrateQty('')
    }catch(e){
      toast.showError('Migration failed: ' + (e.message || e))
    }
  }

  function openEdit(row){
    setEditing(row)
  }

  async function onSaved(){
    await loadInventory()
  }

  const lowStockThreshold = 10
  const lowStockItems = items.filter(i => (Number(i.Count) || 0) < lowStockThreshold)
  const storeItems = items.filter(i => i.Location === 'Store')
  const warehouseItems = items.filter(i => i.Location === 'Warehouse')

  // Search/filter helper
  const filterBySearch = (arr) => {
    const q = (searchTerm || '').trim().toLowerCase()
    if (!q) return arr
    return arr.filter(i => {
      return (
        (i.SKU || '').toString().toLowerCase().includes(q) ||
        (i.ItemName || '').toString().toLowerCase().includes(q) ||
        (i.Category || '').toString().toLowerCase().includes(q) ||
        (i.SupplierName || '').toString().toLowerCase().includes(q) ||
        (i.Location || '').toString().toLowerCase().includes(q)
      )
    })
  }

  const tabs = [
    { id: 'general', label: 'General' },
    { id: 'store', label: 'Store' },
    { id: 'warehouse', label: 'Warehouse' },
  ]

  const columns = [
    { key: 'SKU', label: 'SKU' },
    { key: 'Category', label: 'Category' },
    { key: 'ItemName', label: 'Item' },
    { key: 'Count', label: 'Count' },
    { key: 'Location', label: 'Location' },
    { key: 'Price', label: 'Price' },
    { key: 'SupplierName', label: 'Supplier' },
    { key: 'LastModified', label: 'Last Modified' },
  ]

  // derive supplier list from loaded items (unique)
  const suppliers = Array.from(new Set(items.map(i => (i.SupplierName || '').toString().trim()).filter(Boolean))).sort()

  return (
    <div>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:20,flexWrap:'wrap',gap:16}}>
        <h2 className="section-title" style={{margin:0}}>Inventory Management</h2>
        <button onClick={() => setShowAddModal(true)} className="btn btn-primary" style={{background:'var(--success)'}}>
          <i className='bx bx-plus'></i>
          <span>Add Stock</span>
        </button>
      </div>
      
      <div style={{marginBottom:20}}>
        <TabNav tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />
      </div>

      {activeTab === 'general' && (
        <div>
          <div style={{display:'flex',gap:12,alignItems:'center',marginBottom:20,flexWrap:'wrap'}}>
            <input
              placeholder="Search by SKU, Item, Category, Supplier..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{flex:1,minWidth:200}}
            />
            <button onClick={() => loadInventory()} className="btn" style={{background:'#14b8a6'}}>
              <i className='bx bx-refresh'></i>
              Refresh
            </button>
          </div>

          <div className="card" style={{padding:20,marginBottom:24,background:'var(--stat-warning-bg)',border:'2px solid var(--warning)'}}>
            <h3 className="section-title" style={{color:'var(--stat-warning-text)',display:'flex',alignItems:'center',gap:8,margin:0,marginBottom:16}}>
              <i className='bx bx-error' style={{fontSize:28}}></i>
              Low Stock Alert
            </h3>
            {lowStockItems.length === 0 ? (
              <p style={{margin:0,color:'var(--stat-warning-text)',fontSize:15}}>All items are well stocked!</p>
            ) : (
              <ul style={{margin:0,paddingLeft:24,color:'var(--stat-warning-text)'}}>
                {lowStockItems.map(item => (
                  <li key={`${item.SKU}-${item.Location}`} style={{marginBottom:8,fontSize:15}}>
                    <strong>{item.ItemName}</strong> (SKU: {item.SKU}) - {item.Count} units in {item.Location}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <h3 className="section-title">All Inventory Overview</h3>
          <DataTable columns={[...columns, { key: '__actions', label: 'Actions', render: (v,row) => (
            <div className="button-group">
              <button onClick={()=>openEdit(row)}>Edit</button>
              <button onClick={()=>handleDelete(row.SKU)} style={{background:'#ef4444'}}>Delete</button>
            </div>
          ) }]} data={filterBySearch(items)} loading={loading} maxHeight="600px" />
        </div>
      )}

      {activeTab === 'store' && (
        <div>
          <div style={{display:'flex',gap:12,alignItems:'center',marginBottom:20,flexWrap:'wrap'}}>
            <input
              placeholder="Search Store inventory by SKU, Item, Category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{flex:1,minWidth:200}}
            />
          </div>
          <div style={{marginBottom:16,padding:16,background:'var(--stat-info-bg)',borderRadius:12,border:'2px solid var(--primary)'}}>
            <h3 style={{margin:0,fontSize:18,fontWeight:700,color:'var(--stat-info-text)'}}>
              <i className='bx bx-store' style={{marginRight:8}}></i>
              Store Inventory ({storeItems.length} items)
            </h3>
            <p style={{margin:'8px 0 0 0',color:'var(--text-secondary)',fontSize:14}}>Items available for sale in the store</p>
          </div>
          <DataTable columns={[...columns, { key: '__actions', label: 'Actions', render: (v,row) => (
            <div className="button-group">
              <button onClick={()=>openEdit(row)}>Edit</button>
              <button onClick={()=>handleDelete(row.SKU)} style={{background:'#ef4444'}}>Delete</button>
            </div>
          ) }]} data={filterBySearch(storeItems)} loading={loading} emptyMessage="No items in store" maxHeight="600px" />
        </div>
      )}

      {activeTab === 'warehouse' && (
        <div>
          <div style={{display:'flex',gap:12,alignItems:'center',marginBottom:20,flexWrap:'wrap'}}>
            <input
              placeholder="Search Warehouse inventory by SKU, Item, Category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{flex:1,minWidth:200}}
            />
          </div>
          <div style={{marginBottom:16,padding:16,background:'var(--stat-purple-bg)',borderRadius:12,border:'2px solid var(--secondary)'}}>
            <h3 style={{margin:0,fontSize:18,fontWeight:700,color:'var(--stat-purple-text)'}}>
              <i className='bx bx-package' style={{marginRight:8}}></i>
              Warehouse Inventory ({warehouseItems.length} items)
            </h3>
            <p style={{margin:'8px 0 0 0',color:'var(--text-secondary)',fontSize:14}}>Items stored in the warehouse - migrate to store when needed</p>
          </div>
          <DataTable columns={[...columns, { key: '__actions', label: 'Actions', render: (v,row) => (
            <div className="button-group">
              <button onClick={()=>handleMigrate(row.SKU)} style={{background:'#10b981',color:'white'}}>Migrate to Store</button>
              <button onClick={()=>openEdit(row)}>Edit</button>
              <button onClick={()=>handleDelete(row.SKU)} style={{background:'#ef4444'}}>Delete</button>
            </div>
          ) }]} data={filterBySearch(warehouseItems)} loading={loading} emptyMessage="No items in warehouse" maxHeight="600px" />
        </div>
      )}

      {/* Add Stock Modal */}
      {showAddModal && (
        <Modal title="Add New Stock" onClose={() => setShowAddModal(false)}>
          <form onSubmit={handleAdd}>
            <div className="grid-2" style={{marginBottom:16}}>
              <div>
                <label style={{display:'block',marginBottom:6,fontWeight:600,color:'var(--text-primary)'}}>SKU *</label>
                <input name="sku" placeholder="SKU" required style={{width:'100%'}} />
              </div>
              <div>
                <label style={{display:'block',marginBottom:6,fontWeight:600,color:'var(--text-primary)'}}>Item Name *</label>
                <input name="itemname" placeholder="Item name" required style={{width:'100%'}} />
              </div>
              <div>
                <label style={{display:'block',marginBottom:6,fontWeight:600,color:'var(--text-primary)'}}>Category</label>
                <input name="category" placeholder="Category" style={{width:'100%'}} />
              </div>
              <div>
                <label style={{display:'block',marginBottom:6,fontWeight:600,color:'var(--text-primary)'}}>Count *</label>
                <input name="count" placeholder="Count" type="number" defaultValue={0} style={{width:'100%'}} />
              </div>
              <div>
                <label style={{display:'block',marginBottom:6,fontWeight:600,color:'var(--text-primary)'}}>Location *</label>
                <select name="location" defaultValue="Store" style={{width:'100%'}}>
                  <option>Store</option>
                  <option>Warehouse</option>
                </select>
              </div>
              <div>
                <label style={{display:'block',marginBottom:6,fontWeight:600,color:'var(--text-primary)'}}>Price</label>
                <input name="price" placeholder="Price" type="number" step="0.01" style={{width:'100%'}} />
              </div>
              <div>
                <label style={{display:'block',marginBottom:6,fontWeight:600,color:'var(--text-primary)'}}>Cost</label>
                <input name="cost" placeholder="Cost" type="number" step="0.01" style={{width:'100%'}} />
              </div>
              <div>
                <label style={{display:'block',marginBottom:6,fontWeight:600,color:'var(--text-primary)'}}>Amount Paid</label>
                <input name="amountPaid" placeholder="Amount Paid" type="number" step="0.01" style={{width:'100%'}} />
              </div>
              <div style={{gridColumn:'1 / -1'}}>
                  <label style={{display:'block',marginBottom:6,fontWeight:600,color:'var(--text-primary)'}}>Supplier</label>
                  <div style={{display:'flex',flexDirection:'column',gap:8}}>
                    <div style={{display:'flex',gap:8,alignItems:'center'}}>
                      <select name="supplierSelect" defaultValue={suppliers.length ? suppliers[0] : ''} onChange={(e)=>setSupplierIsNew(e.target.value === '__new__')} style={{flex:1}}>
                        {suppliers.map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                        <option value="__new__">-- Add new supplier --</option>
                      </select>
                    </div>
                    {supplierIsNew && (
                      <input name="supplierNew" placeholder="New supplier name (only if adding)" style={{width:'100%'}} autoFocus />
                    )}
                  </div>
              </div>
            </div>
            <div style={{display:'flex',gap:12,justifyContent:'flex-end',flexWrap:'wrap'}}>
              <button type="button" onClick={() => setShowAddModal(false)} style={{background:'var(--text-muted)'}}>
                Cancel
              </button>
              <button type="submit" style={{background:'var(--success)'}}>
                Add Stock
              </button>
            </div>
          </form>
        </Modal>
      )}

      {editing && <InventoryEditModal initial={editing} onClose={()=>setEditing(null)} onSaved={onSaved} />}

      {/* Migrate to Store Modal */}
      {migrateModal && (
        <Modal title="Migrate to Store" onClose={() => {setMigrateModal(null); setMigrateQty('')}}>
          <div style={{marginBottom:16}}>
            <p style={{marginBottom:12,color:'var(--text-primary)'}}>
              <strong>Item:</strong> {migrateModal.ItemName} ({migrateModal.SKU})
            </p>
            <p style={{marginBottom:12,color:'var(--text-secondary)'}}>
              <strong>Available in Warehouse:</strong> {migrateModal.Count} units
            </p>
            <label style={{display:'block',marginBottom:6,fontWeight:600,color:'var(--text-primary)'}}>
              Quantity to Migrate *
            </label>
            <input 
              type="number" 
              min="1" 
              max={migrateModal.Count}
              value={migrateQty}
              onChange={(e) => setMigrateQty(e.target.value)}
              placeholder={`Max: ${migrateModal.Count}`}
              style={{width:'100%'}}
              autoFocus
            />
          </div>
          <div style={{display:'flex',gap:12,justifyContent:'flex-end'}}>
            <button 
              type="button" 
              onClick={() => {setMigrateModal(null); setMigrateQty('')}} 
              style={{background:'var(--text-muted)'}}
            >
              Cancel
            </button>
            <button 
              onClick={confirmMigrate} 
              style={{background:'var(--success)'}}
            >
              <i className='bx bx-transfer' style={{marginRight:6}}></i>
              Migrate
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
