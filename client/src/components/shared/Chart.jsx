import React from 'react'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from 'recharts'

export default function Chart({ data = [], xKey = 'label', lines = [{ dataKey: 'value', color: '#8884d8' }] }){
  if (!data || data.length === 0) return <div className="card">No chart data</div>

  return (
    <div className="card" style={{height:300}}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey={xKey} />
          <YAxis />
          <Tooltip />
          <Legend />
          {lines.map((ln, idx) => (
            <Line key={idx} type="monotone" dataKey={ln.dataKey} stroke={ln.color} strokeWidth={2} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
