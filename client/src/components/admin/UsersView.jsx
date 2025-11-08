import React, { useEffect, useState } from 'react'
import DataTable from '../shared/DataTable'
import Modal from '../shared/Modal'
import { getUsers, getLogs, createUser, deleteUser } from '../../utils/api'
import { useAuth } from '../../auth'
import { useToast } from '../../ToastContext'

export default function UsersView(){
  const [users, setUsers] = useState([])
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedUserLogs, setSelectedUserLogs] = useState(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const auth = useAuth()
  const toast = useToast()

  useEffect(()=>{
    loadData()
  },[])

  async function loadData(){
    setLoading(true)
    try{
      const [usersRes, logsRes] = await Promise.all([
        getUsers(auth.token),
        getLogs(auth.token, { limit: 500 })
      ])
      if (usersRes) setUsers(usersRes)
      if (logsRes) setLogs(logsRes)
    }catch(err){
      console.error('Failed to load data', err)
      toast.showError('Failed to load users')
    }finally{ setLoading(false) }
  }

  async function handleCreate(e){
    e.preventDefault()
    const form = e.target
    const name = form.name.value.trim()
    const username = form.username.value.trim()
    const password = form.password.value
    if (!name || !username || !password) { toast.showError('name, username and password required'); return }
    try{
      const res = await createUser(auth.token, { name, username, password, role: 'Sales' })
      if (res && res.userId) {
        await loadData()
        form.reset()
        setShowAddModal(false)
        toast.showSuccess('User created')
      }
    }catch(err){
      toast.showError('Failed to create user: ' + (err.message || err))
    }
  }

  async function handleDelete(id){
    if (!confirm('Delete user id ' + id + '?')) return
    try{
      await deleteUser(auth.token, id)
      setUsers(prev => prev.filter(u=>u.id !== id))
      toast.showSuccess('User deleted')
    }catch(e){
      toast.showError('Failed to delete user: ' + (e.message || e))
    }
  }

  function viewUserLogs(userName){
    setSelectedUserLogs(userName)
  }

  const userColumns = [
    { key: 'id', label: 'ID' },
    { key: 'username', label: 'Username' },
    { key: 'name', label: 'Name' },
    { key: 'role', label: 'Role' },
    { key: 'email', label: 'Email' },
  ]

  const logColumns = [
    { key: 'id', label: 'Log ID' },
    { key: 'action', label: 'Action' },
    { key: 'timestamp', label: 'Time' },
  ]

  const filteredLogs = selectedUserLogs 
    ? logs.filter(log => log.name === selectedUserLogs)
    : []

  return (
    <div>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
        <h2>Users Management</h2>
        <button 
          onClick={() => setShowAddModal(true)}
          style={{display:'flex',alignItems:'center',gap:8,background:'#10b981'}}
        >
          <i className='bx bx-plus'></i>
          Add User
        </button>
      </div>

      <DataTable 
        columns={[...userColumns, { 
          key: '__actions', 
          label: 'Actions', 
          render: (v,row) => (
            <div className="button-group">
              <button onClick={()=>viewUserLogs(row.name)} style={{background:'#3b82f6',color:'white'}}>
                View Logs
              </button>
              <button onClick={()=>handleDelete(row.id)} style={{background:'#ef4444'}}>Delete</button>
            </div>
          ) 
        }]} 
        data={users} 
        loading={loading} 
        emptyMessage="No users found"
        maxHeight="600px"
      />

      {selectedUserLogs && (
        <div style={{marginTop:24}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
            <h3>Logs for User: {selectedUserLogs}</h3>
            <button onClick={()=>setSelectedUserLogs(null)}>Close</button>
          </div>
          <DataTable 
            columns={logColumns} 
            data={filteredLogs} 
            emptyMessage={`No logs found for ${selectedUserLogs}`}
            maxHeight="400px"
          />
        </div>
      )}

      {/* Add User Modal */}
      {showAddModal && (
        <Modal title="Create New User" onClose={() => setShowAddModal(false)}>
          <form onSubmit={handleCreate}>
            <div style={{display:'flex',flexDirection:'column',gap:16,marginBottom:16}}>
              <div>
                <label style={{display:'block',marginBottom:6,fontWeight:600,color:'var(--text-primary)'}}>Full Name *</label>
                <input name="name" placeholder="Full name" required style={{width:'100%'}} />
              </div>
              <div>
                <label style={{display:'block',marginBottom:6,fontWeight:600,color:'var(--text-primary)'}}>Username *</label>
                <input name="username" placeholder="Username" required style={{width:'100%'}} />
              </div>
              <div>
                <label style={{display:'block',marginBottom:6,fontWeight:600,color:'var(--text-primary)'}}>Password *</label>
                <input name="password" placeholder="Password" type="password" required style={{width:'100%'}} />
              </div>
            </div>
            <div style={{display:'flex',gap:12,justifyContent:'flex-end'}}>
              <button type="button" onClick={() => setShowAddModal(false)} style={{background:'var(--text-muted)'}}>
                Cancel
              </button>
              <button type="submit" style={{background:'var(--success)'}}>
                Create User
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
