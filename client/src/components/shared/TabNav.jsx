import React from 'react'

export default function TabNav({ tabs = [], activeTab, onTabChange }){
  return (
    <div className="tab-nav">
      {tabs.map(tab => (
        <button
          key={tab.id}
          onClick={() => onTabChange(tab.id)}
          className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}
