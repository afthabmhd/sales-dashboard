import React from 'react'

export default function Modal({ title = '', children, onClose }){
  return (
    <div style={{
      position:'fixed',
      inset:0,
      background:'rgba(0,0,0,0.5)',
      display:'flex',
      alignItems:'center',
      justifyContent:'center',
      zIndex:9999,
      backdropFilter:'blur(4px)'
    }}>
      <div style={{
        background:'var(--card-bg)',
        borderRadius:12,
        width:'90%',
        maxWidth:600,
        maxHeight:'90vh',
        overflow:'auto',
        boxShadow:'0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)'
      }}>
        <div style={{
          position:'sticky',
          top:0,
          background:'var(--card-bg)',
          borderBottom:'1px solid var(--border)',
          padding:'16px 24px',
          display:'flex',
          justifyContent:'space-between',
          alignItems:'center',
          zIndex:1
        }}>
          <h3 style={{margin:0, fontSize:18, fontWeight:600, color:'var(--text-primary)'}}>{title}</h3>
          <button 
            onClick={onClose}
            style={{
              background:'var(--hover-bg)',
              border:'none',
              borderRadius:6,
              padding:'8px 16px',
              cursor:'pointer',
              fontSize:14,
              fontWeight:500,
              color:'var(--text-primary)'
            }}
          >
            Close
          </button>
        </div>
        <div style={{padding:'24px'}}>
          {children}
        </div>
      </div>
    </div>
  )
}
