import React from 'react'
import { ResponsiveContainer, PieChart as RechartsPie, Pie, Cell, Tooltip, Legend } from 'recharts'

const COLORS = ['#2563eb', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899', '#6366f1']

const renderLabel = (entry) => {
  return `${entry.name}: $${entry.value.toFixed(2)}`
}

export default function PieChart({ data = [], nameKey = 'name', valueKey = 'value' }){
  if (!data || data.length === 0) return <div style={{padding:24,textAlign:'center',color:'#6b7280'}}>No chart data</div>

  return (
    <div style={{height:300}}>
      <ResponsiveContainer>
        <RechartsPie>
          <Pie
            data={data}
            dataKey={valueKey}
            nameKey={nameKey}
            cx="50%"
            cy="50%"
            outerRadius={80}
            label={renderLabel}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(value) => `﷼${value.toFixed(2)}`} />
          <Legend />
        </RechartsPie>
      </ResponsiveContainer>
    </div>
  )
}
