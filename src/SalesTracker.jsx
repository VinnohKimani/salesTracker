import React, { useState, useEffect } from 'react'

// Simple Sales Tracker — single-file React component
// Features:
// - Add / edit / delete sales (date, item, qty, price, notes)
// - Persistent data using localStorage
// - Summary: total revenue, total quantity, number of sales
// - CSV export and import
// - Search + sort
// - Responsive layout using Tailwind utility classes (assumes Tailwind is available)

export default function SalesTracker() {
  const STORAGE_KEY = 'sales_tracker_data_v1'
  const [sales, setSales] = useState([])
  const [query, setQuery] = useState('')
  const [form, setForm] = useState({ id: null, date: '', item: '', qty: 1, price: 0.0, notes: '' })
  const [editing, setEditing] = useState(false)
  const [sortBy, setSortBy] = useState('date_desc')

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      try { setSales(JSON.parse(raw)) } catch (e) { console.error(e) }
    }
  }, [])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sales))
  }, [sales])

  function resetForm() {
    setForm({ id: null, date: new Date().toISOString().slice(0,10), item: '', qty: 1, price: 0.0, notes: '' })
    setEditing(false)
  }

  useEffect(()=>{ resetForm() }, [])

  function handleChange(e) {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: name === 'qty' ? Number(value) : name === 'price' ? Number(value) : value }))
  }

  function handleAddOrUpdate(e) {
    e.preventDefault()
    if (!form.item || !form.date) return alert('Please provide at least a date and item name.')

    if (editing && form.id !== null) {
      setSales(prev => prev.map(s => s.id === form.id ? { ...form } : s))
      resetForm()
    } else {
      const id = Date.now()
      setSales(prev => [{ ...form, id }, ...prev])
      resetForm()
    }
  }

  function handleEdit(id) {
    const s = sales.find(x => x.id === id)
    if (!s) return
    setForm({ ...s })
    setEditing(true)
  }

  function handleDelete(id) {
    if (!confirm('Delete this sale?')) return
    setSales(prev => prev.filter(x => x.id !== id))
  }

  function totalRevenue() {
    return sales.reduce((acc, s) => acc + (Number(s.qty) * Number(s.price)), 0)
  }
  function totalQty() { return sales.reduce((a,s)=>a+Number(s.qty),0) }

  function filtered() {
    const q = query.trim().toLowerCase()
    let out = sales.filter(s => {
      if (!q) return true
      return (s.item||'').toLowerCase().includes(q) || (s.notes||'').toLowerCase().includes(q) || (s.date||'').includes(q)
    })

    switch(sortBy) {
      case 'date_asc': out = out.sort((a,b)=> (a.date > b.date?1:-1)); break
      case 'date_desc': out = out.sort((a,b)=> (a.date < b.date?1:-1)); break
      case 'amount_desc': out = out.sort((a,b)=> (a.qty*a.price < b.qty*b.price?1:-1)); break
      case 'amount_asc': out = out.sort((a,b)=> (a.qty*a.price > b.qty*b.price?1:-1)); break
      default: break
    }
    return out
  }

  function exportCSV() {
    const header = ['id','date','item','qty','price','notes']
    const rows = sales.map(s => [s.id, s.date, `"${String(s.item).replace(/"/g,'""')}"`, s.qty, s.price, `"${String(s.notes||'').replace(/"/g,'""')}"`])
    const csv = [header.join(','), ...rows.map(r=>r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `sales_export_${new Date().toISOString().slice(0,10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  function importCSV(file) {
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const text = ev.target.result
        const lines = text.split(/\r?\n/).filter(Boolean)
        const [header, ...data] = lines
        const parsed = data.map(line => {
          // naive CSV split — expects no commas inside quoted fields in this simple parser
          const parts = line.split(',')
          return { id: Number(parts[0]), date: parts[1], item: parts[2].replace(/^"|"$/g, ''), qty: Number(parts[3]), price: Number(parts[4]), notes: (parts[5]||'').replace(/^"|"$/g, '') }
        })
        setSales(prev => [...parsed, ...prev])
        alert('Imported ' + parsed.length + ' rows')
      } catch (err) { alert('Failed to parse CSV: ' + err.message) }
    }
    reader.readAsText(file)
  }

  return (
    <div className="min-h-screen p-6 bg-gradient-to-b from-slate-50 to-white">
      <div className="max-w-5xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Sales Tracker</h1>
          <div className="text-sm text-slate-600">Persistent (local only) • Quick CSV export/import</div>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <form className="md:col-span-1 bg-white p-4 rounded shadow" onSubmit={handleAddOrUpdate}>
            <h2 className="font-semibold mb-3">{editing? 'Edit Sale' : 'Add Sale'}</h2>
            <label className="block text-sm">Date</label>
            <input name="date" value={form.date} onChange={handleChange} type="date" className="w-full border rounded p-2 mb-2" />

            <label className="block text-sm">Item</label>
            <input name="item" value={form.item} onChange={handleChange} placeholder="Item or service" className="w-full border rounded p-2 mb-2" />

            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-sm">Qty</label>
                <input name="qty" value={form.qty} onChange={handleChange} type="number" min="1" className="w-full border rounded p-2 mb-2" />
              </div>
              <div className="flex-1">
                <label className="block text-sm">Price</label>
                <input name="price" value={form.price} onChange={handleChange} type="number" step="0.01" className="w-full border rounded p-2 mb-2" />
              </div>
            </div>

            <label className="block text-sm">Notes (optional)</label>
            <textarea name="notes" value={form.notes} onChange={handleChange} className="w-full border rounded p-2 mb-3" rows={3} />

            <div className="flex gap-2">
              <button type="submit" className="px-3 py-2 bg-sky-600 text-white rounded">{editing? 'Save Changes' : 'Add Sale'}</button>
              <button type="button" onClick={resetForm} className="px-3 py-2 border rounded">Clear</button>
            </div>

            <div className="mt-4 text-sm text-slate-600">
              <div>Total sales: <strong>{sales.length}</strong></div>
              <div>Total quantity: <strong>{totalQty()}</strong></div>
              <div>Total revenue: <strong>KES {totalRevenue().toFixed(2)}</strong></div>
            </div>
          </form>

          <div className="md:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search by item, notes, or date" className="flex-1 border rounded p-2" />
              <select value={sortBy} onChange={e=>setSortBy(e.target.value)} className="border rounded p-2">
                <option value="date_desc">Newest</option>
                <option value="date_asc">Oldest</option>
                <option value="amount_desc">Amount (high → low)</option>
                <option value="amount_asc">Amount (low → high)</option>
              </select>
              <button onClick={exportCSV} className="px-3 py-2 border rounded">Export CSV</button>
              <label className="px-3 py-2 border rounded cursor-pointer">
                Import
                <input type="file" accept=".csv" className="hidden" onChange={e=>{ if(e.target.files?.[0]) importCSV(e.target.files[0]) }} />
              </label>
            </div>

            <div className="bg-white rounded shadow overflow-hidden">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="p-2 text-left">Date</th>
                    <th className="p-2 text-left">Item</th>
                    <th className="p-2 text-right">Qty</th>
                    <th className="p-2 text-right">Price</th>
                    <th className="p-2 text-right">Amount</th>
                    <th className="p-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered().map(s => (
                    <tr key={s.id} className="border-t">
                      <td className="p-2">{s.date}</td>
                      <td className="p-2">{s.item}<div className="text-xs text-slate-500">{s.notes}</div></td>
                      <td className="p-2 text-right">{s.qty}</td>
                      <td className="p-2 text-right">{Number(s.price).toFixed(2)}</td>
                      <td className="p-2 text-right">{(Number(s.qty)*Number(s.price)).toFixed(2)}</td>
                      <td className="p-2 text-center">
                        <button onClick={()=>handleEdit(s.id)} className="text-sm mr-2">Edit</button>
                        <button onClick={()=>handleDelete(s.id)} className="text-sm text-red-600">Delete</button>
                      </td>
                    </tr>
                  ))}
                  {filtered().length === 0 && (
                    <tr><td colSpan={6} className="p-4 text-center text-slate-500">No sales yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>

          </div>
        </section>

        <footer className="mt-6 text-xs text-slate-500">This app stores data locally in your browser using localStorage. To back up your data, use Export CSV.</footer>
      </div>
    </div>
  )
}