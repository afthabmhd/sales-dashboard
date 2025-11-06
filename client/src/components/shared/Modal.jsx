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
        background:'#fff',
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
          background:'#fff',
          borderBottom:'1px solid #e5e7eb',
          padding:'16px 24px',
          display:'flex',
          justifyContent:'space-between',
          alignItems:'center',
          zIndex:1
        }}>
          <h3 style={{margin:0, fontSize:18, fontWeight:600}}>{title}</h3>
          <button 
            onClick={onClose}
            style={{
              background:'#f3f4f6',
              border:'none',
              borderRadius:6,
              padding:'8px 16px',
              cursor:'pointer',
              fontSize:14,
              fontWeight:500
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
