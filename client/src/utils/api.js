const API_BASE = import.meta.env.VITE_API_BASE || '/api'

async function request(path, options = {}){
  const url = API_BASE + path
  const res = await fetch(url, options)
  const text = await res.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch(e){ data = text }
  if (!res.ok) {
    const err = new Error(data && data.message ? data.message : `Request failed: ${res.status}`)
    err.response = data
    throw err
  }
  return data
}

export async function login(username, password){
  return request('/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  })
}

export async function getInventory(token, params = {}){
  const qs = new URLSearchParams(params).toString()
  const res = await request('/inventory' + (qs ? '?' + qs : ''), { headers: { Authorization: `Bearer ${token}` } })
  // server returns { success: true, data: rows }
  return Array.isArray(res?.data) ? res.data : []
}

export async function getUsers(token){
  const res = await request('/users', { headers: { Authorization: `Bearer ${token}` } })
  return Array.isArray(res?.data) ? res.data : []
}

export async function getCustomers(token){
  const res = await request('/customers', { headers: { Authorization: `Bearer ${token}` } })
  return Array.isArray(res?.data) ? res.data : []
}

export async function getLogs(token, params = {}){
  const qs = new URLSearchParams(params).toString()
  const res = await request('/logs' + (qs ? '?' + qs : ''), { headers: { Authorization: `Bearer ${token}` } })
  return Array.isArray(res?.data) ? res.data : []
}

export async function getSales(token){
  // Return array of sales for backward compatibility with callers that expect an array
  const res = await request('/sales', { headers: { Authorization: `Bearer ${token}` } })
  return Array.isArray(res?.data) ? res.data : []
}

export async function getSalesWithParams(token, params = {}){
  // Filter out undefined values to prevent "undefined" string in query params
  const cleanParams = Object.entries(params).reduce((acc, [key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      acc[key] = value;
    }
    return acc;
  }, {});
  const qs = new URLSearchParams(cleanParams).toString();
  const res = await request('/sales' + (qs ? '?' + qs : ''), { headers: { Authorization: `Bearer ${token}` } })
  return res
}

export async function getFinances(token){
  const res = await request('/finances', { headers: { Authorization: `Bearer ${token}` } })
  // returns { success: true, summary, pendingPayments, recentExpenses }
  return res
}

export async function postSale(token, salePayload){
  return request('/sales', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(salePayload)
  })
}

export async function createCustomer(token, customer){
  return request('/customers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(customer)
  })
}

export async function createUser(token, user){
  return request('/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(user)
  })
}

export async function deleteUser(token, id){
  return request('/users/' + id, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }
  })
}

export async function postPurchaseStock(token, payload){
  return request('/purchase-stock', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload)
  })
}

export async function deleteInventory(token, sku){
  return request('/inventory/' + encodeURIComponent(sku), {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }
  })
}

export async function updateInventory(token, sku, payload){
  return request('/inventory/' + encodeURIComponent(sku), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload)
  })
}

export async function putFinancesPayment(token, body){
  return request('/finances/payment', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body)
  })
}

export async function deleteCustomer(token, id){
  return request('/customers/' + id, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }
  })
}

export default { login, getInventory, getUsers, getCustomers, getLogs, getSales, getFinances, postSale, createCustomer, createUser, deleteUser, postPurchaseStock, deleteInventory, updateInventory, putFinancesPayment, deleteCustomer }
