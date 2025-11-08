import React from 'react'

export default function DataTable({ columns = [], data = [], loading = false, emptyMessage = 'No data found', maxHeight = '500px', scrollable = true }){
  if (loading) return (
    <div className="card" style={{padding:16, display:'flex',alignItems:'center',justifyContent:'center'}}>
      <div>Loading...</div>
    </div>
  )
  // Ensure data is always an array
  const safeData = Array.isArray(data) ? data : []
  if (safeData.length === 0) return <div className="card">{emptyMessage}</div>

  const containerStyle = scrollable ? {
    maxHeight: maxHeight,
    overflowY: 'auto',
    overflowX: 'auto',
  } : {
    overflowX: 'auto'
  }

  return (
    <div className="card" style={containerStyle}>
      <table style={{width:'100%',borderCollapse:'collapse'}}>
        <thead>
          <tr>
            {columns.map(col => (
              <th key={col.key}>{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {safeData.map((row, idx) => (
            <tr key={idx}>
              {columns.map(col => (
                <td key={col.key}>{col.render ? col.render(row[col.key], row) : row[col.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
