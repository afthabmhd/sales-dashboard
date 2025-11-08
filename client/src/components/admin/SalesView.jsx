import React, { useEffect, useState } from 'react'
import DataTable from '../shared/DataTable'
import TabNav from '../shared/TabNav'
import Chart from '../shared/Chart'
import PieChart from '../shared/PieChart'
import BarChart from '../shared/BarChart'
import { getSales, getSalesWithParams } from '../../utils/api'
import { useAuth } from '../../auth'
import { useToast } from '../../ToastContext'

export default function SalesView(){
  const [sales, setSales] = useState([])
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('analytics')
  // all sales list state
  const [allSales, setAllSales] = useState([])
  const [allLoading, setAllLoading] = useState(false)
  const [allOffset, setAllOffset] = useState(0)
  const [allLimit] = useState(200)
  const [allTotal, setAllTotal] = useState(null)
  const [searchQ, setSearchQ] = useState('')
  const [sortBy, setSortBy] = useState('Timestamp:desc')
  const [groupBy, setGroupBy] = useState('none')
  const auth = useAuth()
  const toast = useToast()

  useEffect(()=>{
    loadSales()
  },[])

  // Load initial chunk for All Sales when user opens tab
  useEffect(() => {
    if (activeTab === 'allsales' && allSales.length === 0) {
      loadMoreAllSales(true)
    }
  }, [activeTab])

  // Debounce search/sort/group changes for All Sales
  useEffect(() => {
    if (activeTab !== 'allsales') return
    const id = setTimeout(() => {
      setAllSales([])
      setAllOffset(0)
      loadMoreAllSales(true)
    }, 350)
    return () => clearTimeout(id)
  }, [searchQ, sortBy, groupBy, activeTab])

  async function loadSales(){
    setLoading(true)
    try{
      const res = await getSales(auth.token)
      if (res && Array.isArray(res)) setSales(res)
    }catch(e){
      console.error('Failed to load sales', e)
      toast.showError('Failed to load sales')
    }finally{ setLoading(false) }
  }

  // Fetch paginated sales for All Sales tab
  async function loadMoreAllSales(reset = false){
    if (allLoading) return
    setAllLoading(true)
    try{
      const offset = reset ? 0 : allOffset
      const params = { limit: allLimit, offset, q: searchQ || undefined, sort: sortBy }
      const res = await getSalesWithParams(auth.token, params)
      if (res && Array.isArray(res.data)) {
        setAllTotal(res.total ?? null)
        setAllSales(prev => reset ? res.data : [...prev, ...res.data])
        setAllOffset(prev => reset ? res.data.length : prev + res.data.length)
      }
    }catch(e){
      console.error('Failed to load all sales', e)
      toast.showError('Failed to load sales')
    }finally{ setAllLoading(false) }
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

  const tabs = [ { id: 'analytics', label: 'Analytics' }, { id: 'allsales', label: 'All Sales' } ]

  return (
    <div>
      {/* Header with tabs */}
      <div style={{marginBottom:20}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:20,flexWrap:'wrap',gap:16}}>
          <h2 className="section-title" style={{margin:0}}>Sales</h2>
          <TabNav tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />
        </div>
      </div>

      {activeTab === 'analytics' && (
        <>
          <div className="grid-auto" style={{marginBottom:24}}>
            
            <div className="card" style={{padding:20,background:'var(--stat-success-bg)',border:'2px solid var(--success)'}}>
              <h3 style={{marginTop:0,display:'flex',alignItems:'center',gap:8,fontSize:15,color:'var(--stat-success-text)',marginBottom:12,fontWeight:700}}>
                <i className='bx bx-dollar-circle' style={{fontSize:26}}></i>
                Total Revenue
              </h3>
              <p style={{fontSize:32,fontWeight:'bold',margin:0,color:'var(--stat-success-text)',lineHeight:1}}>
                ﷼{totalRevenue.toFixed(2)}
              </p>
              <p style={{color:'var(--text-secondary)',marginBottom:0,marginTop:8,fontSize:13}}>From {sales.length} sales transactions</p>
            </div>

            <div className="card" style={{padding:20,background:'var(--stat-info-bg)',border:'2px solid var(--primary)'}}>
              <h3 style={{marginTop:0,display:'flex',alignItems:'center',gap:8,fontSize:15,color:'var(--stat-info-text)',marginBottom:12,fontWeight:700}}>
                <i className='bx bx-shopping-bag' style={{fontSize:26}}></i>
                Total Sales
              </h3>
              <p style={{fontSize:32,fontWeight:'bold',margin:0,color:'var(--stat-info-text)',lineHeight:1}}>
                {sales.length}
              </p>
              <p style={{color:'var(--text-secondary)',marginBottom:0,marginTop:8,fontSize:13}}>
                Avg: ﷼{sales.length > 0 ? (totalRevenue / sales.length).toFixed(2) : '0.00'} per sale
              </p>
            </div>

            <div className="card" style={{padding:20,background:'var(--stat-purple-bg)',border:'2px solid var(--secondary)'}}>
              <h3 style={{marginTop:0,display:'flex',alignItems:'center',gap:8,fontSize:15,color:'var(--stat-purple-text)',marginBottom:12,fontWeight:700}}>
                <i className='bx bx-trending-up' style={{fontSize:26}}></i>
                Top Category
              </h3>
              <p style={{fontSize:26,fontWeight:'bold',margin:0,color:'var(--stat-purple-text)',lineHeight:1}}>
                {categoryData.length > 0 ? categoryData[0].name : 'N/A'}
              </p>
              <p style={{color:'var(--text-secondary)',marginBottom:0,marginTop:8,fontSize:13}}>
                              <div style={{fontSize:13,color:'#6b7280',marginTop:4}}>
                ﷼{categoryData.length > 0 ? categoryData[0].value.toFixed(2) : '0.00'} revenue
              </div>
              </p>
            </div>
          </div>          <div className="grid-auto" style={{marginBottom:24}}>
            <div className="card" style={{padding:20}}>
              <h3 style={{margin:0,marginBottom:20,fontSize:18,fontWeight:700}}>Sales by Category</h3>
              <PieChart 
                data={categoryData} 
                nameKey="name" 
                valueKey="value"
              />
            </div>

            <div className="card" style={{padding:20}}>
              <h3 style={{margin:0,marginBottom:20,fontSize:18,fontWeight:700}}>Top 10 Items by Revenue</h3>
              <BarChart 
                data={itemData} 
                xKey="name" 
                bars={[{ dataKey: 'value', color: '#3b82f6' }]} 
              />
            </div>
          </div>

          <div className="card" style={{padding:20,marginBottom:24}}>
            <h3 style={{margin:0,marginBottom:20,fontSize:18,fontWeight:700}}>Revenue Over Time</h3>
            <Chart 
              data={revenueOverTime} 
              xKey="date" 
              lines={[{ dataKey: 'revenue', color: '#10b981' }]} 
            />
          </div>

          <div className="card" style={{padding:20}}>
            <h3 style={{margin:0,marginBottom:20,fontSize:18,fontWeight:700}}>Recent Sales Transactions</h3>
            <DataTable columns={columns} data={sales} loading={loading} emptyMessage="No sales found" maxHeight="600px" />
          </div>
        </>
      )}

      {activeTab === 'allsales' && (
        <div className="card" style={{padding:20}}>
          <div style={{display:'flex',gap:8,alignItems:'center',marginBottom:20,flexWrap:'wrap'}}>
            <input 
              placeholder="Search by Sale ID..." 
              value={searchQ} 
              onChange={e=>setSearchQ(e.target.value)} 
              style={{flex:1,minWidth:200}} 
            />
            <select value={sortBy} onChange={e=>setSortBy(e.target.value)} style={{minWidth:140}}>
              <option value="Timestamp:desc">Date ⬇</option>
              <option value="Timestamp:asc">Date ⬆</option>
              <option value="FinalPrice:desc">Amount ⬇</option>
              <option value="FinalPrice:asc">Amount ⬆</option>
            </select>
            <select value={groupBy} onChange={e=>setGroupBy(e.target.value)} style={{minWidth:160}}>
              <option value="none">No Group</option>
              <option value="Category">Group by Category</option>
              <option value="SalesRepName">Group by Sales Rep</option>
              <option value="date">Group by Date</option>
            </select>
          </div>

          <div style={{ 
            maxHeight: 600, 
            overflowY: 'auto', 
            border: '2px solid #cbd5e1', 
            borderRadius:12
          }} onScroll={(e)=>{
            const el = e.currentTarget
            if (el.scrollTop + el.clientHeight >= el.scrollHeight - 200) {
              // near bottom
              if (!allLoading && (allTotal === null || allSales.length < allTotal)) loadMoreAllSales(false)
            }
          }}>
            {allSales.length === 0 && !allLoading && (
              <div style={{padding:40,textAlign:'center',color:'var(--text-muted)'}}>
                <i className='bx bx-search-alt' style={{fontSize:48,marginBottom:12}}></i>
                <div>No sales to show</div>
              </div>
            )}

            {groupBy === 'none' && (
              <table style={{width:'100%',borderCollapse:'collapse'}}>
                <thead>
                  <tr>
                    <th style={{padding:12,textAlign:'left',fontWeight:700,fontSize:13,background:'var(--primary)',color:'#fff'}}>ID</th>
                    <th style={{padding:12,textAlign:'left',fontWeight:700,fontSize:13,background:'var(--primary)',color:'#fff'}}>Date/Time</th>
                    <th style={{padding:12,textAlign:'left',fontWeight:700,fontSize:13,background:'var(--primary)',color:'#fff'}}>Rep</th>
                    <th style={{padding:12,textAlign:'left',fontWeight:700,fontSize:13,background:'var(--primary)',color:'#fff'}}>SKU</th>
                    <th style={{padding:12,textAlign:'left',fontWeight:700,fontSize:13,background:'var(--primary)',color:'#fff'}}>Item</th>
                    <th style={{padding:12,textAlign:'right',fontWeight:700,fontSize:13,background:'var(--primary)',color:'#fff'}}>Final</th>
                  </tr>
                </thead>
                <tbody>
                  {allSales.map(s => (
                    <tr key={s.Id} style={{borderBottom:'1px solid var(--border)'}}>
                      <td style={{padding:12,fontSize:14}}>{s.Id}</td>
                      <td style={{padding:12,fontSize:14,color:'var(--text-secondary)'}}>{s.Timestamp ? new Date(s.Timestamp).toLocaleString() : ''}</td>
                      <td style={{padding:12,fontSize:14}}>{s.SalesRepName}</td>
                      <td style={{padding:12,fontSize:14,fontFamily:'var(--font-mono)',color:'var(--primary)'}}>{s.SKU}</td>
                      <td style={{padding:12,fontSize:14}}>{s.ItemName}</td>
                      <td style={{padding:12,fontSize:14,textAlign:'right',fontWeight:600}}>﷼{(s.FinalPrice || 0).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {groupBy !== 'none' && (
              <div>
                {/* Simple grouping client-side */}
                {Object.entries(allSales.reduce((acc, s) => {
                  let key = 'Unknown'
                  if (groupBy === 'Category') key = s.Category || 'Uncategorized'
                  else if (groupBy === 'SalesRepName') key = s.SalesRepName || 'Unknown'
                  else if (groupBy === 'date') key = s.Timestamp ? s.Timestamp.split('T')[0] : 'Unknown'
                  acc[key] = acc[key] || []
                  acc[key].push(s)
                  return acc
                }, {})).map(([group, items]) => (
                  <div key={group} className="card" style={{marginBottom:12,padding:12}}>
                    <h4 style={{marginTop:0}}>{group} <small style={{color:'#6b7280'}}>({items.length})</small></h4>
                    <div>
                      {items.slice(0, 50).map(s => (
                        <div key={s.Id} style={{display:'flex',justifyContent:'space-between',padding:'6px 0',borderBottom:'1px solid #f3f4f6'}}>
                          <div>{s.Timestamp ? new Date(s.Timestamp).toLocaleString() : ''} — {s.ItemName} ({s.SKU})</div>
                          <div style={{fontWeight:700}}>﷼{(s.FinalPrice||0).toFixed(2)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {allLoading && (
              <div style={{padding:12,textAlign:'center'}}>Loading...</div>
            )}

            {(!allLoading && allTotal !== null && allSales.length >= allTotal) && (
              <div style={{padding:20,textAlign:'center',color:'var(--text-muted)',fontSize:14}}>End of results</div>
            )}
          </div>
        </div>
      )}

    </div>
  )
}
