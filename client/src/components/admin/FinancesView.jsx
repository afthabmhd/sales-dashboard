import React, { useEffect, useState } from 'react'
import Chart from '../shared/Chart'
import TabNav from '../shared/TabNav'
import DataTable from '../shared/DataTable'
import { getFinances, getSales } from '../../utils/api'
import { useAuth } from '../../auth'
import { putFinancesPayment } from '../../utils/api'
import { useToast } from '../../ToastContext'

export default function FinancesView(){
  const [summary, setSummary] = useState(null)
  const [pending, setPending] = useState([])
  const [recent, setRecent] = useState([])
  const [sales, setSales] = useState([])
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('general')
  const auth = useAuth()
  const toast = useToast()
  const [paymentAmount, setPaymentAmount] = useState('')
  const [selectedPurchase, setSelectedPurchase] = useState(null)

  useEffect(()=>{
    loadData()
  },[])

  async function loadData(){
    setLoading(true)
    try{
      const [finRes, salesRes] = await Promise.all([
        getFinances(auth.token),
        getSales(auth.token)
      ])
      console.log('Finances API Response:', finRes)
      console.log('Sales API Response:', salesRes)
      if (finRes) {
        setSummary(finRes.summary || null)
        setPending(finRes.pendingPayments || [])
        setRecent(finRes.recentExpenses || [])
      }
      if (salesRes) setSales(salesRes)
    }catch(e){
      console.error('Failed to load finances', e)
      toast.showError('Failed to load finances')
    }finally{ setLoading(false) }
  }

  async function handlePayment(purchaseId, amount){
    const amt = parseFloat(amount)
    if (!amt || !purchaseId) { toast.showError('Enter valid amount'); return }
    try{
      await putFinancesPayment(auth.token, { purchaseId, amountPaid: amt })
      await loadData()
      setPaymentAmount('')
      setSelectedPurchase(null)
      toast.showSuccess('Payment recorded')
    }catch(err){ 
      toast.showError('Payment failed: ' + (err.message || err)) 
    }
  }

  // Calculate daily revenue
  const dateMap = {}
  sales.forEach(s => {
    const date = s.Timestamp ? s.Timestamp.split('T')[0] : 'Unknown'
    dateMap[date] = (dateMap[date] || 0) + (s.FinalPrice || 0)
  })
  const dailyRevenue = Object.keys(dateMap)
    .sort()
    .map(date => ({ date, revenue: dateMap[date] }))

  const tabs = [
    { id: 'general', label: 'General' },
    { id: 'expenses', label: 'All Expenses' },
    { id: 'income', label: 'All Income' },
  ]

  const cashFlowData = summary ? [
    { label: 'Revenue', value: summary.revenue || 0 },
    { label: 'Cost', value: summary.cost || 0 },
    { label: 'Cash Flow', value: summary.cashFlow || 0 },
  ] : []

  const paidExpenses = recent.filter(e => e.AmountPaid >= e.Cost)
  const pendingExpenses = recent.filter(e => e.AmountPaid < e.Cost)

  return (
    <div>
      <h2>Finances</h2>
      
      <div style={{marginBottom:20}}>
        <TabNav tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />
      </div>

      {activeTab === 'general' && (
        <div>
          {loading && <div>Loading...</div>}
          {!loading && !summary && <div style={{padding:24,textAlign:'center',color:'#ef4444'}}>No financial data available</div>}
          {!loading && summary && (
            <>
              <h3>Financial Overview</h3>
              <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(200px, 1fr))',gap:16,marginBottom:16}}>
                <div className="card" style={{padding:16,background:'#f0fdf4'}}>
                  <h4 style={{margin:'0 0 8px 0',color:'#6b7280'}}>Revenue</h4>
                  <p style={{fontSize:28,fontWeight:'bold',margin:0,color:'#10b981'}}>
                    ﷼{summary.revenue.toFixed(2)}
                  </p>
                </div>
                <div className="card" style={{padding:16,background:'#fef3c7'}}>
                  <h4 style={{margin:'0 0 8px 0',color:'#6b7280'}}>Cost</h4>
                  <p style={{fontSize:28,fontWeight:'bold',margin:0,color:'#f59e0b'}}>
                    ﷼{summary.cost.toFixed(2)}
                  </p>
                </div>
                <div className="card" style={{padding:16,background:'#fee2e2'}}>
                  <h4 style={{margin:'0 0 8px 0',color:'#6b7280'}}>Payment Pending</h4>
                  <p style={{fontSize:28,fontWeight:'bold',margin:0,color:'#ef4444'}}>
                    ﷼{summary.paymentPending.toFixed(2)}
                  </p>
                </div>
                <div className="card" style={{padding:16,background: summary.cashFlow >= 0 ? '#f0fdf4' : '#fee2e2'}}>
                  <h4 style={{margin:'0 0 8px 0',color:'#6b7280'}}>Net Cash Flow</h4>
                  <p style={{fontSize:28,fontWeight:'bold',margin:0,color: summary.cashFlow >= 0 ? '#10b981' : '#ef4444'}}>
                    ﷼{summary.cashFlow.toFixed(2)}
                  </p>
                </div>
              </div>

              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16,marginBottom:16}}>
                <div className="card" style={{padding:16}}>
                  <h3 style={{marginTop:0}}>Cash Flow Overview</h3>
                  <Chart data={cashFlowData} xKey="label" lines={[{ dataKey: 'value', color: '#3b82f6' }]} />
                </div>

                <div className="card" style={{padding:16}}>
                  <h3 style={{marginTop:0}}>Daily Revenue</h3>
                  <Chart data={dailyRevenue} xKey="date" lines={[{ dataKey: 'revenue', color: '#10b981' }]} />
                </div>
              </div>

              <h3>Payments Due</h3>
              <DataTable 
                columns={[
                  { key: 'purchaseId', label: 'Purchase ID' },
                  { key: 'supplierName', label: 'Supplier' },
                  { key: 'amountPending', label: 'Amount Pending', render: (v) => `﷼${v.toFixed(2)}` },
                  { key: '__actions', label: 'Actions', render: (v, row) => (
                    <div style={{display:'flex',gap:8,alignItems:'center'}}>
                      <input 
                        placeholder="Amount" 
                        value={selectedPurchase === row.purchaseId ? paymentAmount : ''} 
                        onChange={e=>{ setSelectedPurchase(row.purchaseId); setPaymentAmount(e.target.value) }} 
                        style={{width:120}} 
                        type="number"
                        step="0.01"
                        onClick={(e) => e.stopPropagation()}
                      />
                      <button 
                        onClick={(e)=>{ e.stopPropagation(); handlePayment(row.purchaseId, paymentAmount) }}
                        style={{background:'var(--success)',whiteSpace:'nowrap'}}
                      >
                        Record Payment
                      </button>
                    </div>
                  )}
                ]}
                data={pending}
                loading={loading}
                emptyMessage={
                  <div style={{textAlign:'center',padding:24,color:'var(--success)'}}>
                    <i className='bx bx-check-circle' style={{fontSize:48,marginBottom:8}}></i>
                    <div style={{fontSize:18,fontWeight:600,marginBottom:4}}>No pending payments!</div>
                    <div style={{color:'var(--text-secondary)'}}>All expenses are fully paid</div>
                  </div>
                }
                maxHeight="400px"
              />
            </>
          )}
        </div>
      )}

      {activeTab === 'expenses' && (
        <div>
          <h3 style={{marginBottom:16}}>All Expenses</h3>
          
          <div style={{marginBottom:16}}>
            <span style={{padding:'6px 12px',background:'#10b981',color:'white',borderRadius:4,marginRight:8}}>
              Paid: {paidExpenses.length}
            </span>
            <span style={{padding:'6px 12px',background:'#ef4444',color:'white',borderRadius:4}}>
              Pending: {pendingExpenses.length}
            </span>
          </div>

          <h4>Pending Expenses</h4>
          <DataTable 
            columns={[
              { key: 'purchaseId', label: 'Purchase ID' },
              { key: 'date', label: 'Date' },
              { key: 'supplier', label: 'Supplier' },
              { key: 'SKU', label: 'SKU' },
              { key: 'ItemName', label: 'Item' },
              { key: 'Count', label: 'Count' },
              { key: 'Cost', label: 'Total Cost' },
              { key: 'AmountPaid', label: 'Amount Paid' },
              { key: 'amountPending', label: 'Pending', render: (v, row) => (row.Cost - row.AmountPaid).toFixed(2) },
            ]}
            data={pendingExpenses}
            loading={loading}
            emptyMessage="No pending expenses"
            maxHeight="400px"
          />

          <h4 style={{marginTop:24}}>Paid Expenses</h4>
          <DataTable 
            columns={[
              { key: 'purchaseId', label: 'Purchase ID' },
              { key: 'date', label: 'Date' },
              { key: 'supplier', label: 'Supplier' },
              { key: 'SKU', label: 'SKU' },
              { key: 'ItemName', label: 'Item' },
              { key: 'Count', label: 'Count' },
              { key: 'Cost', label: 'Total Cost' },
            ]}
            data={paidExpenses}
            loading={loading}
            emptyMessage="No paid expenses"
            maxHeight="400px"
          />
        </div>
      )}

      {activeTab === 'income' && (
        <div>
          <h3>All Income (Sales Revenue)</h3>
          <DataTable 
            columns={[
              { key: 'Id', label: 'Sale ID' },
              { key: 'Timestamp', label: 'Date/Time', render: (v) => v ? new Date(v).toLocaleString() : '' },
              { key: 'SalesRepName', label: 'Sales Rep' },
              { key: 'ItemName', label: 'Item' },
              { key: 'Category', label: 'Category' },
              { key: 'FinalPrice', label: 'Revenue' },
            ]}
            data={sales}
            loading={loading}
            emptyMessage="No sales found"
            maxHeight="600px"
          />
        </div>
      )}
    </div>
  )
}
