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
  const [editing, setEditing] = useState(null)
  const [activeTab, setActiveTab] = useState('general')
  const [showAddModal, setShowAddModal] = useState(false)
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
      if (res) setItems(res)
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
      SupplierName: f.supplier.value.trim() || 'Unknown',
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
  const lowStockItems = items.filter(i => i.Count < lowStockThreshold)
  const storeItems = items.filter(i => i.Location === 'Store')
  const warehouseItems = items.filter(i => i.Location === 'Warehouse')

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

  return (
    <div>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16,flexWrap:'wrap',gap:12}}>
        <h2 style={{margin:0}}>Inventory Management</h2>
        <button 
          onClick={() => setShowAddModal(true)}
          style={{display:'flex',alignItems:'center',gap:8,background:'#10b981'}}
        >
          <i className='bx bx-plus'></i>
          Add Stock
        </button>
      </div>
      
      <TabNav tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />

      {activeTab === 'general' && (
        <div>
          <div className="card" style={{padding:16,marginBottom:16,background:'#fef3c7'}}>
            <h3 style={{marginTop:0}}>⚠️ Low Stock Alert</h3>
            {lowStockItems.length === 0 ? (
              <p>All items are well stocked!</p>
            ) : (
              <ul>
                {lowStockItems.map(item => (
                  <li key={`${item.SKU}-${item.Location}`}>
                    <strong>{item.ItemName}</strong> (SKU: {item.SKU}) - {item.Count} units in {item.Location}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <h3>All Inventory Overview</h3>
          <DataTable columns={[...columns, { key: '__actions', label: 'Actions', render: (v,row) => (
            <div className="button-group">
              <button onClick={()=>openEdit(row)}>Edit</button>
              <button onClick={()=>handleDelete(row.SKU)} style={{background:'#ef4444'}}>Delete</button>
            </div>
          ) }]} data={items} loading={loading} maxHeight="600px" />
        </div>
      )}

      {activeTab === 'store' && (
        <div>
          <h3>Store Inventory ({storeItems.length} items)</h3>
          <p style={{color:'#6b7280',marginBottom:16}}>Items available for sale in the store</p>
          <DataTable columns={[...columns, { key: '__actions', label: 'Actions', render: (v,row) => (
            <div className="button-group">
              <button onClick={()=>openEdit(row)}>Edit</button>
              <button onClick={()=>handleDelete(row.SKU)} style={{background:'#ef4444'}}>Delete</button>
            </div>
          ) }]} data={storeItems} loading={loading} emptyMessage="No items in store" maxHeight="600px" />
        </div>
      )}

      {activeTab === 'warehouse' && (
        <div>
          <h3>Warehouse Inventory ({warehouseItems.length} items)</h3>
          <p style={{color:'#6b7280',marginBottom:16}}>Items stored in the warehouse - migrate to store when needed</p>
          <DataTable columns={[...columns, { key: '__actions', label: 'Actions', render: (v,row) => (
            <div className="button-group">
              <button onClick={()=>handleMigrate(row.SKU)} style={{background:'#10b981',color:'white'}}>Migrate to Store</button>
              <button onClick={()=>openEdit(row)}>Edit</button>
              <button onClick={()=>handleDelete(row.SKU)} style={{background:'#ef4444'}}>Delete</button>
            </div>
          ) }]} data={warehouseItems} loading={loading} emptyMessage="No items in warehouse" maxHeight="600px" />
        </div>
      )}

      {/* Add Stock Modal */}
      {showAddModal && (
        <Modal title="Add New Stock" onClose={() => setShowAddModal(false)}>
          <form onSubmit={handleAdd}>
            <div className="grid-2" style={{marginBottom:16}}>
              <div>
                <label style={{display:'block',marginBottom:6,fontWeight:600}}>SKU *</label>
                <input name="sku" placeholder="SKU" required style={{width:'100%'}} />
              </div>
              <div>
                <label style={{display:'block',marginBottom:6,fontWeight:600}}>Item Name *</label>
                <input name="itemname" placeholder="Item name" required style={{width:'100%'}} />
              </div>
              <div>
                <label style={{display:'block',marginBottom:6,fontWeight:600}}>Category</label>
                <input name="category" placeholder="Category" style={{width:'100%'}} />
              </div>
              <div>
                <label style={{display:'block',marginBottom:6,fontWeight:600}}>Count *</label>
                <input name="count" placeholder="Count" type="number" defaultValue={0} style={{width:'100%'}} />
              </div>
              <div>
                <label style={{display:'block',marginBottom:6,fontWeight:600}}>Location *</label>
                <select name="location" defaultValue="Store" style={{width:'100%'}}>
                  <option>Store</option>
                  <option>Warehouse</option>
                </select>
              </div>
              <div>
                <label style={{display:'block',marginBottom:6,fontWeight:600}}>Price</label>
                <input name="price" placeholder="Price" type="number" step="0.01" style={{width:'100%'}} />
              </div>
              <div>
                <label style={{display:'block',marginBottom:6,fontWeight:600}}>Cost</label>
                <input name="cost" placeholder="Cost" type="number" step="0.01" style={{width:'100%'}} />
              </div>
              <div>
                <label style={{display:'block',marginBottom:6,fontWeight:600}}>Amount Paid</label>
                <input name="amountPaid" placeholder="Amount Paid" type="number" step="0.01" style={{width:'100%'}} />
              </div>
              <div style={{gridColumn:'1 / -1'}}>
                <label style={{display:'block',marginBottom:6,fontWeight:600}}>Supplier</label>
                <input name="supplier" placeholder="Supplier" style={{width:'100%'}} />
              </div>
            </div>
            <div style={{display:'flex',gap:12,justifyContent:'flex-end',flexWrap:'wrap'}}>
              <button type="button" onClick={() => setShowAddModal(false)} style={{background:'#94a3b8'}}>
                Cancel
              </button>
              <button type="submit" style={{background:'#10b981'}}>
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
            <p style={{marginBottom:12}}>
              <strong>Item:</strong> {migrateModal.ItemName} ({migrateModal.SKU})
            </p>
            <p style={{marginBottom:12,color:'#6b7280'}}>
              <strong>Available in Warehouse:</strong> {migrateModal.Count} units
            </p>
            <label style={{display:'block',marginBottom:6,fontWeight:600}}>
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
              style={{background:'#94a3b8'}}
            >
              Cancel
            </button>
            <button 
              onClick={confirmMigrate} 
              style={{background:'#10b981'}}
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
