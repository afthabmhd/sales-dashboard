import React, { useEffect, useState } from 'react'
import DataTable from '../shared/DataTable'
import { getLogs, getUsers } from '../../utils/api'
import { useAuth } from '../../auth'
import { useToast } from '../../ToastContext'

export default function LogsView(){
  const [logs, setLogs] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedUser, setSelectedUser] = useState('all')
  const [sortBy, setSortBy] = useState('time-desc') // time-desc, time-asc, user, action
  const [groupBy, setGroupBy] = useState('none') // none, user, action, date
  const auth = useAuth()
  const toast = useToast()

  useEffect(()=>{
    async function load(){
      setLoading(true)
      try{
        const [logsRes, usersRes] = await Promise.all([
          getLogs(auth.token, { limit: 500 }),
          getUsers(auth.token)
        ])
        if (logsRes) setLogs(logsRes)
        if (usersRes) setUsers(usersRes)
      }catch(e){
        console.error('Failed to load logs', e)
        toast.showError('Failed to load logs')
      }finally{ setLoading(false) }
    }
    load()
  },[])

  const filteredLogs = selectedUser === 'all' 
    ? logs 
    : logs.filter(log => log.name === selectedUser)

  // Sort logs
  const sortedLogs = [...filteredLogs].sort((a, b) => {
    switch(sortBy) {
      case 'time-desc':
        return new Date(b.timestamp) - new Date(a.timestamp)
      case 'time-asc':
        return new Date(a.timestamp) - new Date(b.timestamp)
      case 'user':
        return (a.name || '').localeCompare(b.name || '')
      case 'action':
        return (a.action || '').localeCompare(b.action || '')
      default:
        return 0
    }
  })

  // Group logs
  const groupedLogs = {}
  if (groupBy === 'none') {
    groupedLogs['All Logs'] = sortedLogs
  } else if (groupBy === 'user') {
    sortedLogs.forEach(log => {
      const key = log.name || 'Unknown User'
      if (!groupedLogs[key]) groupedLogs[key] = []
      groupedLogs[key].push(log)
    })
  } else if (groupBy === 'action') {
    sortedLogs.forEach(log => {
      const key = log.action || 'Unknown Action'
      if (!groupedLogs[key]) groupedLogs[key] = []
      groupedLogs[key].push(log)
    })
  } else if (groupBy === 'date') {
    sortedLogs.forEach(log => {
      const key = log.timestamp ? new Date(log.timestamp).toLocaleDateString() : 'Unknown Date'
      if (!groupedLogs[key]) groupedLogs[key] = []
      groupedLogs[key].push(log)
    })
  }

  const columns = [
    { key: 'id', label: 'ID' },
    { key: 'name', label: 'User' },
    { key: 'role', label: 'Role' },
    { key: 'action', label: 'Action' },
    { key: 'timestamp', label: 'Time' },
  ]

  return (
    <div>
      <h2>Activity Logs</h2>
      <p style={{color:'#6b7280',marginBottom:16}}>View-only log of all user actions in the system</p>
      
      <div style={{display:'flex',gap:16,marginBottom:16,flexWrap:'wrap'}}>
        <div>
          <label style={{marginRight:8,fontWeight:'bold'}}>Filter by User:</label>
          <select value={selectedUser} onChange={(e) => setSelectedUser(e.target.value)} style={{padding:'6px 12px'}}>
            <option value="all">All Users</option>
            {users.map(user => (
              <option key={user.id} value={user.name}>{user.name} ({user.username})</option>
            ))}
          </select>
        </div>

        <div>
          <label style={{marginRight:8,fontWeight:'bold'}}>Sort by:</label>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} style={{padding:'6px 12px'}}>
            <option value="time-desc">Time (Newest First)</option>
            <option value="time-asc">Time (Oldest First)</option>
            <option value="user">User (A-Z)</option>
            <option value="action">Action (A-Z)</option>
          </select>
        </div>

        <div>
          <label style={{marginRight:8,fontWeight:'bold'}}>Group by:</label>
          <select value={groupBy} onChange={(e) => setGroupBy(e.target.value)} style={{padding:'6px 12px'}}>
            <option value="none">No Grouping</option>
            <option value="user">User</option>
            <option value="action">Action Type</option>
            <option value="date">Date</option>
          </select>
        </div>

        <div style={{marginLeft:'auto',color:'#6b7280',display:'flex',alignItems:'center'}}>
          <i className='bx bx-info-circle' style={{marginRight:6}}></i>
          Showing {sortedLogs.length} of {logs.length} logs
        </div>
      </div>

      {groupBy === 'none' ? (
        <DataTable columns={columns} data={sortedLogs} loading={loading} emptyMessage="No logs found" maxHeight="600px" />
      ) : (
        Object.keys(groupedLogs).map(groupKey => (
          <div key={groupKey} style={{marginBottom:24}}>
            <h3 style={{
              background:'#f1f5f9',
              padding:'12px 16px',
              borderRadius:8,
              marginBottom:12,
              display:'flex',
              alignItems:'center',
              gap:8
            }}>
              <i className='bx bx-folder' style={{color:'#2563eb'}}></i>
              {groupKey} 
              <span style={{
                background:'#2563eb',
                color:'white',
                padding:'2px 8px',
                borderRadius:12,
                fontSize:12,
                fontWeight:600
              }}>
                {groupedLogs[groupKey].length}
              </span>
            </h3>
            <DataTable columns={columns} data={groupedLogs[groupKey]} emptyMessage="No logs in this group" maxHeight="400px" />
          </div>
        ))
      )}
    </div>
  )
}

