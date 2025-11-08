import React, { useMemo, useState } from 'react'
import Modal from './Modal'
import DataTable from './DataTable'

export default function SalesModal({ open, onClose, sales = [] }){
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('timestamp_desc')
  const [groupBy, setGroupBy] = useState('none')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const filtered = useMemo(() => {
    const q = (search || '').trim().toLowerCase()
    let s = sales.slice()
    // basic filters
    if (minPrice) s = s.filter(x => (Number(x.FinalPrice) || 0) >= parseFloat(minPrice))
    if (maxPrice) s = s.filter(x => (Number(x.FinalPrice) || 0) <= parseFloat(maxPrice))
    if (dateFrom) s = s.filter(x => x.Timestamp && x.Timestamp >= dateFrom)
    if (dateTo) s = s.filter(x => x.Timestamp && x.Timestamp <= (dateTo + 'T23:59:59'))

    if (q) {
      s = s.filter(x => (
        (x.SKU || '').toString().toLowerCase().includes(q) ||
        (x.ItemName || '').toString().toLowerCase().includes(q) ||
        (x.Category || '').toString().toLowerCase().includes(q) ||
        (x.SalesRepName || '').toString().toLowerCase().includes(q) ||
        (x.CustomerId || '').toString().toLowerCase().includes(q)
      ))
    }

    // sorting
    const [field, dir] = sort.split('_')
    s.sort((a,b)=>{
      let av = 0, bv = 0
      if (field === 'timestamp') { av = new Date(a.Timestamp || 0).getTime(); bv = new Date(b.Timestamp || 0).getTime() }
      else if (field === 'price') { av = Number(a.FinalPrice) || 0; bv = Number(b.FinalPrice) || 0 }
      else { av = (a[field] || '').toString().localeCompare((b[field] || '').toString()) }
      return dir === 'asc' ? (av > bv ? 1 : av < bv ? -1 : 0) : (av < bv ? 1 : av > bv ? -1 : 0)
    })

    return s
  }, [sales, search, sort, minPrice, maxPrice, dateFrom, dateTo])

  // grouping helper
  const grouped = useMemo(() => {
    if (groupBy === 'none') return null
    const map = {}
    filtered.forEach(s => {
      let key = ''
      if (groupBy === 'salesrep') key = s.SalesRepName || 'Unknown'
      else if (groupBy === 'category') key = s.Category || 'Uncategorized'
      else if (groupBy === 'date') key = s.Timestamp ? s.Timestamp.split('T')[0] : 'Unknown'
      map[key] = map[key] || { key, count:0, total:0, items:[] }
      map[key].count += 1
      map[key].total += Number(s.FinalPrice) || 0
      map[key].items.push(s)
    })
    return Object.values(map).sort((a,b)=>b.total - a.total)
  }, [filtered, groupBy])

  const columns = [
    { key: 'Id', label: 'ID' },
    { key: 'Timestamp', label: 'Date/Time', render: v => v ? new Date(v).toLocaleString() : '' },
    { key: 'SalesRepName', label: 'Sales Rep' },
    { key: 'SKU', label: 'SKU' },
    { key: 'Category', label: 'Category' },
    { key: 'ItemName', label: 'Item' },
    { key: 'FinalPrice', label: 'Final Price' },
    { key: 'CustomerId', label: 'Customer ID' }
  ]

  return (
    <Modal title={`Sales (${filtered.length})`} onClose={onClose} open={open}>
      <div style={{display:'flex',gap:12,alignItems:'center',marginBottom:12,flexWrap:'wrap'}}>
        <input placeholder="Search SKU, item, category, rep, customer" value={search} onChange={e=>setSearch(e.target.value)} style={{flex:1,minWidth:200}} />
        <select value={sort} onChange={e=>setSort(e.target.value)}>
          <option value="timestamp_desc">Newest</option>
          <option value="timestamp_asc">Oldest</option>
          <option value="price_desc">Price: High → Low</option>
          <option value="price_asc">Price: Low → High</option>
        </select>
        <select value={groupBy} onChange={e=>setGroupBy(e.target.value)}>
          <option value="none">No Group</option>
          <option value="salesrep">Group by Sales Rep</option>
          <option value="category">Group by Category</option>
          <option value="date">Group by Date</option>
        </select>
      </div>

      <div style={{display:'flex',gap:12,marginBottom:12,flexWrap:'wrap'}}>
        <input type="number" placeholder="Min price" value={minPrice} onChange={e=>setMinPrice(e.target.value)} style={{width:120}} />
        <input type="number" placeholder="Max price" value={maxPrice} onChange={e=>setMaxPrice(e.target.value)} style={{width:120}} />
        <input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} />
        <input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} />
      </div>

      {grouped ? (
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(240px,1fr))',gap:12}}>
          {grouped.map(g => (
            <div key={g.key} className="card" style={{padding:12}}>
              <h4 style={{marginTop:0}}>{g.key}</h4>
              <p style={{margin:'6px 0 8px 0',color:'#6b7280'}}>{g.count} sales • ${g.total.toFixed(2)}</p>
              <div style={{maxHeight:200,overflow:'auto'}}>
                <table style={{width:'100%',fontSize:13}}>
                  <tbody>
                    {g.items.slice(0,20).map(it => (
                      <tr key={it.Id}>
                        <td style={{padding:'6px 8px'}}>{it.ItemName}</td>
                        <td style={{padding:'6px 8px',textAlign:'right'}}>${(Number(it.FinalPrice)||0).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div>
          <DataTable columns={columns} data={filtered} loading={false} maxHeight="420px" />
        </div>
      )}
    </Modal>
  )
}
