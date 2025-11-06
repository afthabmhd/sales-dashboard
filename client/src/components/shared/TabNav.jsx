import React from 'react'

export default function TabNav({ tabs = [], activeTab, onTabChange }){
  return (
    <div style={{
      display:'flex',
      gap:8,
      borderBottom:'3px solid #e2e8f0',
      marginBottom:24,
      overflowX:'auto',
      paddingBottom:4
    }}>
      {tabs.map(tab => (
        <button
          key={tab.id}
          onClick={() => onTabChange(tab.id)}
          style={{
            padding:'12px 24px',
            border:'none',
            background: activeTab === tab.id 
              ? 'linear-gradient(135deg,#6366f1,#ec4899)' 
              : 'transparent',
            color: activeTab === tab.id ? '#fff' : '#64748b',
            cursor:'pointer',
            borderRadius:'12px 12px 0 0',
            fontWeight: activeTab === tab.id ? '700' : '600',
            fontSize:14,
            transition:'all 0.3s',
            position:'relative',
            boxShadow: activeTab === tab.id ? '0 4px 6px -1px rgba(99,102,241,0.3)' : 'none',
            transform: activeTab === tab.id ? 'translateY(-2px)' : 'none'
          }}
        >
          {tab.label}
          {activeTab === tab.id && (
            <div style={{
              position:'absolute',
              bottom:-4,
              left:0,
              right:0,
              height:3,
              background:'linear-gradient(135deg,#6366f1,#ec4899)',
              borderRadius:'3px 3px 0 0'
            }}/>
          )}
        </button>
      ))}
    </div>
  )
}
