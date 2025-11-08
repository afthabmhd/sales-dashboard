import React, { useEffect, useState } from 'react'
import DataTable from '../shared/DataTable'
import Modal from '../shared/Modal'
import { getCustomers, createCustomer } from '../../utils/api'
import { useAuth } from '../../auth'
import { deleteCustomer } from '../../utils/api'
import { useToast } from '../../ToastContext'

export default function CustomersView(){
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const auth = useAuth()
  const toast = useToast()

  useEffect(()=>{
    async function load(){
      setLoading(true)
      try{
        const res = await getCustomers(auth.token)
        if (res) setCustomers(res)
      }catch(e){
        console.error('Failed to load customers', e)
      }finally{ setLoading(false) }
    }
    load()
  },[])

  async function addCustomer(e){
    e.preventDefault()
    try{
      const res = await createCustomer(auth.token, { name, phone, email })
      if (res && res.custId) {
        setCustomers(prev=>[{ custId: res.custId, name, phone, email, loyaltyPoints:0 }, ...prev])
        setName(''); setPhone(''); setEmail('')
        setShowAddModal(false)
        toast.showSuccess('Customer created')
      }
    }catch(e){
      toast.showError('Failed to create customer: ' + (e.message || e))
    }
  }

  async function handleDelete(id){
    if (!confirm('Delete customer ' + id + '?')) return
    try{
      await deleteCustomer(auth.token, id)
      setCustomers(prev => prev.filter(c => c.custId !== id))
      toast.showSuccess('Customer deleted')
    }catch(e){
      toast.showError('Failed to delete customer: ' + (e.message || e))
    }
  }

  const columns = [
    { key: 'custId', label: 'ID' },
    { key: 'name', label: 'Name' },
    { key: 'phone', label: 'Phone' },
    { key: 'email', label: 'Email' },
    { key: 'loyaltyPoints', label: 'Points' },
  ]

  return (
    <div>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
        <h2>Customers</h2>
        <button 
          onClick={() => setShowAddModal(true)}
          style={{display:'flex',alignItems:'center',gap:8,background:'#10b981'}}
        >
          <i className='bx bx-plus'></i>
          Add Customer
        </button>
      </div>

      <DataTable columns={[...columns, { key: '__actions', label: 'Actions', render: (v,row) => (<button onClick={()=>handleDelete(row.custId)}>Delete</button>) }]} data={customers} loading={loading} maxHeight="600px" />

      {/* Add Customer Modal */}
      {showAddModal && (
        <Modal title="Add New Customer" onClose={() => setShowAddModal(false)}>
          <form onSubmit={addCustomer}>
            <div style={{display:'flex',flexDirection:'column',gap:16,marginBottom:16}}>
              <div>
                <label style={{display:'block',marginBottom:6,fontWeight:600,color:'var(--text-primary)'}}>Name *</label>
                <input placeholder="Name" value={name} onChange={e=>setName(e.target.value)} required style={{width:'100%'}} />
              </div>
              <div>
                <label style={{display:'block',marginBottom:6,fontWeight:600,color:'var(--text-primary)'}}>Phone</label>
                <input placeholder="Phone" value={phone} onChange={e=>setPhone(e.target.value)} style={{width:'100%'}} />
              </div>
              <div>
                <label style={{display:'block',marginBottom:6,fontWeight:600,color:'var(--text-primary)'}}>Email</label>
                <input placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} style={{width:'100%'}} />
              </div>
            </div>
            <div style={{display:'flex',gap:12,justifyContent:'flex-end'}}>
              <button type="button" onClick={() => setShowAddModal(false)} style={{background:'var(--text-muted)'}}>
                Cancel
              </button>
              <button type="submit" style={{background:'var(--success)'}}>
                Add Customer
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
