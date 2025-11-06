import React, { useEffect, useState } from 'react'
import DataTable from '../shared/DataTable'
import Chart from '../shared/Chart'
import PieChart from '../shared/PieChart'
import BarChart from '../shared/BarChart'
import { getSales } from '../../utils/api'
import { useAuth } from '../../auth'
import { useToast } from '../../ToastContext'

export default function SalesView(){
  const [sales, setSales] = useState([])
  const [loading, setLoading] = useState(false)
  const auth = useAuth()
  const toast = useToast()

  useEffect(()=>{
    loadSales()
  },[])

  async function loadSales(){
    setLoading(true)
    try{
      const res = await getSales(auth.token)
      if (res) setSales(res)
    }catch(e){
      console.error('Failed to load sales', e)
      toast.showError('Failed to load sales')
    }finally{ setLoading(false) }
  }

  // Calculate statistics
  const totalRevenue = sales.reduce((sum, s) => sum + (s.FinalPrice || 0), 0)
  
  // Sales by category
  const categoryMap = {}
  sales.forEach(s => {
    const cat = s.Category || 'Uncategorized'
    categoryMap[cat] = (categoryMap[cat] || 0) + (s.FinalPrice || 0)
  })
  const categoryData = Object.keys(categoryMap).map(cat => ({ 
    name: cat, 
    value: categoryMap[cat] 
  }))

  // Sales by item
  const itemMap = {}
  sales.forEach(s => {
    const item = s.ItemName || 'Unknown'
    itemMap[item] = (itemMap[item] || 0) + (s.FinalPrice || 0)
  })
  const itemData = Object.keys(itemMap)
    .map(item => ({ name: item, value: itemMap[item] }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10) // Top 10 items

  // Revenue over time (by day)
  const dateMap = {}
  sales.forEach(s => {
    const date = s.Timestamp ? s.Timestamp.split('T')[0] : 'Unknown'
    dateMap[date] = (dateMap[date] || 0) + (s.FinalPrice || 0)
  })
  const revenueOverTime = Object.keys(dateMap)
    .sort()
    .map(date => ({ date, revenue: dateMap[date] }))

  const columns = [
    { key: 'Id', label: 'ID' },
    { key: 'Timestamp', label: 'Date/Time', render: (v) => v ? new Date(v).toLocaleString() : '' },
    { key: 'SalesRepName', label: 'Sales Rep' },
    { key: 'SKU', label: 'SKU' },
    { key: 'Category', label: 'Category' },
    { key: 'ItemName', label: 'Item' },
    { key: 'Price', label: 'Price' },
    { key: 'Discount', label: 'Discount' },
    { key: 'FinalPrice', label: 'Final Price' },
    { key: 'CustomerId', label: 'Customer ID' },
  ]

  return (
    <div>
      <h2>Sales Analytics</h2>

      <div className="grid-auto" style={{marginBottom:16}}>
        <div className="card" style={{padding:16,background:'#f0fdf4'}}>
          <h3 style={{marginTop:0,display:'flex',alignItems:'center',gap:8}}>
            <i className='bx bx-dollar-circle' style={{fontSize:24,color:'#10b981'}}></i>
            Total Revenue
          </h3>
          <p style={{fontSize:32,fontWeight:'bold',margin:0,color:'#10b981'}}>
            ${totalRevenue.toFixed(2)}
          </p>
          <p style={{color:'#6b7280',marginBottom:0}}>From {sales.length} sales transactions</p>
        </div>

        <div className="card" style={{padding:16,background:'#eff6ff'}}>
          <h3 style={{marginTop:0,display:'flex',alignItems:'center',gap:8}}>
            <i className='bx bx-shopping-bag' style={{fontSize:24,color:'#2563eb'}}></i>
            Total Sales
          </h3>
          <p style={{fontSize:32,fontWeight:'bold',margin:0,color:'#2563eb'}}>
            {sales.length}
          </p>
          <p style={{color:'#6b7280',marginBottom:0}}>
            Avg: ${sales.length > 0 ? (totalRevenue / sales.length).toFixed(2) : '0.00'} per sale
          </p>
        </div>

        <div className="card" style={{padding:16,background:'#faf5ff'}}>
          <h3 style={{marginTop:0,display:'flex',alignItems:'center',gap:8}}>
            <i className='bx bx-trending-up' style={{fontSize:24,color:'#8b5cf6'}}></i>
            Top Category
          </h3>
          <p style={{fontSize:24,fontWeight:'bold',margin:0,color:'#8b5cf6'}}>
            {categoryData.length > 0 ? categoryData[0].name : 'N/A'}
          </p>
          <p style={{color:'#6b7280',marginBottom:0}}>
            ${categoryData.length > 0 ? categoryData[0].value.toFixed(2) : '0.00'} revenue
          </p>
        </div>
      </div>

      <div className="grid-auto" style={{marginBottom:16}}>
        <div className="card" style={{padding:16}}>
          <h3 style={{margin:0,marginBottom:16}}>Sales by Category</h3>
          <PieChart 
            data={categoryData} 
            nameKey="name" 
            valueKey="value"
          />
        </div>

        <div className="card" style={{padding:16}}>
          <h3 style={{margin:0,marginBottom:16}}>Top 10 Items by Revenue</h3>
          <BarChart 
            data={itemData} 
            xKey="name" 
            bars={[{ dataKey: 'value', color: '#3b82f6' }]} 
          />
        </div>
      </div>

      <div className="card" style={{padding:16,marginBottom:16}}>
        <h3 style={{margin:0,marginBottom:16}}>Revenue Over Time</h3>
        <Chart 
          data={revenueOverTime} 
          xKey="date" 
          lines={[{ dataKey: 'revenue', color: '#10b981' }]} 
        />
      </div>

      <h3>All Sales Transactions</h3>
      <DataTable columns={columns} data={sales} loading={loading} emptyMessage="No sales found" maxHeight="600px" />
    </div>
  )
}
