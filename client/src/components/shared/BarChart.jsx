import React from 'react'
import { ResponsiveContainer, BarChart as RechartsBar, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from 'recharts'

export default function BarChart({ data = [], xKey = 'name', bars = [{ dataKey: 'value', color: '#2563eb' }] }){
  if (!data || data.length === 0) return <div style={{padding:24,textAlign:'center',color:'#6b7280'}}>No chart data</div>

  return (
    <div style={{height:300}}>
      <ResponsiveContainer>
        <RechartsBar data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey={xKey} />
          <YAxis />
          <Tooltip formatter={(value) => `﷼${value.toFixed(2)}`} />
          <Legend />
          {bars.map((bar, idx) => (
            <Bar key={idx} dataKey={bar.dataKey} fill={bar.color} />
          ))}
        </RechartsBar>
      </ResponsiveContainer>
    </div>
  )
}
