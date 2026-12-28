import React, { useEffect, useState } from 'react'
import DataTable from '../shared/DataTable'
import TabNav from '../shared/TabNav'
import Modal from '../shared/Modal'
import ConfirmModal from '../shared/ConfirmModal'
import PageHeader from '../shared/PageHeader'
import SearchInput from '../shared/SearchInput'
import Figure from '../shared/Figure'
import Field from '../shared/Field'
import Garment from '../shared/Garment'
import Meter from '../shared/Meter'
import SplitBar from '../shared/SplitBar'
import InventoryEditModal from './InventoryEditModal'
import { addStock, deleteInventory, getInventory, moveToStore } from '../../utils/api'
import { useToast } from '../../ToastContext'
import { dateTime, money, number } from '../../utils/format'

const LOW_STOCK = 10
const SEARCHED = ['SKU', 'ItemName', 'Category', 'SupplierName', 'Location']
const unitsIn = list => list.reduce((sum, i) => sum + i.Count, 0)
const valueOf = list => list.reduce((sum, i) => sum + i.Count * i.Price, 0)

export default function InventoryView(){
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [editing, setEditing] = useState(null)
  const [activeTab, setActiveTab] = useState('general')
  const [showAddModal, setShowAddModal] = useState(false)
  const [supplierIsNew, setSupplierIsNew] = useState(false)
  const [migrateModal, setMigrateModal] = useState(null)
  const [migrateQty, setMigrateQty] = useState('')
  const [deleting, setDeleting] = useState(null)

  const toast = useToast()

  useEffect(() => {
    loadInventory()
  }, [])

  async function loadInventory(){
    setLoading(true)
    try{
      setItems(await getInventory())
    }catch(err){
      toast.showError('Failed to load inventory')
    }finally{ setLoading(false) }
  }

  async function handleAdd(e){
    e.preventDefault()
    const f = e.target
    const payload = {
      SKU: f.sku.value.trim(),
      Category: f.category.value.trim() || 'General',
      ItemName: f.itemname.value.trim(),
      Count: parseInt(f.count.value,10) || 0,
      Location: f.location.value,
      SupplierName: (supplierIsNew ? f.supplierNew.value.trim() : f.supplierSelect.value) || 'Unknown',
      Cost: parseFloat(f.cost.value) || 0,
      AmountPaid: parseFloat(f.amountPaid.value) || 0,
      Price: parseFloat(f.price.value) || 0
    }
    try{
      await addStock(payload)
      await loadInventory()
      closeAdd()
      toast.showSuccess('Stock added')
    }catch(err){
      toast.showError('Failed to add stock: ' + err.message)
    }
  }

  async function handleDelete({ SKU, Location }){
    try{
      await deleteInventory(SKU, Location)
      setItems(prev => prev.filter(i => i.SKU !== SKU || i.Location !== Location))
      toast.showSuccess('Inventory deleted')
    }catch(e){
      toast.showError('Failed to delete inventory: ' + e.message)
    }
  }

  async function confirmMigrate(e){
    e.preventDefault()
    const qty = Number(migrateQty) // the form only allows 1 up to what's there
    try{
      await moveToStore(migrateModal.SKU, qty)
      await loadInventory()
      toast.showSuccess(`Moved ${qty} ${qty === 1 ? 'unit' : 'units'} to the store`)
      closeMigrate()
    }catch(e){
      toast.showError('Move failed: ' + e.message)
    }
  }

  const lowStockItems = items.filter(i => i.Count < LOW_STOCK)
  const storeItems = items.filter(i => i.Location === 'Store')
  const warehouseItems = items.filter(i => i.Location === 'Warehouse')

  const tabs = [
    { id: 'general', label: 'All stock', count: items.length },
    { id: 'store', label: 'Store', count: storeItems.length },
    { id: 'warehouse', label: 'Warehouse', count: warehouseItems.length },
  ]
  const query = searchTerm.trim().toLowerCase()
  const visibleItems = { general: items, store: storeItems, warehouse: warehouseItems }[activeTab]
    .filter(item => !query || SEARCHED.some(name => item[name].toLowerCase().includes(query)))

  const columns = [
    { key: 'ItemName', label: 'Item', className: 'strong', render: (v, row) => <div className="product-cell"><Garment of={`${row.SKU} ${v}`} />{v}</div> },
    { key: 'SKU', label: 'SKU', render: v => <span className="sku">{v}</span> },
    { key: 'Category', label: 'Category' },
    { key: 'Count', label: 'In stock', className: 'num', render: v => v < LOW_STOCK
      ? <span className={`pill ${v === 0 ? 'pill-danger' : 'pill-warning'}`}>{v === 0 ? 'Out of stock' : `${v} left`}</span>
      : number(v) },
    ...(activeTab === 'general' ? [{ key: 'Location', label: 'Location' }] : []),
    { key: 'Price', label: 'Price', className: 'num', render: money },
    { key: 'SupplierName', label: 'Supplier', className: 'nowrap' },
    { key: 'LastModified', label: 'Updated', className: 'nowrap', render: dateTime },
    { key: '__actions', label: '', render: (v, row) => (
      <div className="row-actions">
        {row.Location === 'Warehouse' && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMigrateModal(row)}>Move to store</button>
        )}
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(row)} aria-label={`Edit ${row.ItemName}`}>Edit</button>
        <button type="button" className="btn btn-remove btn-icon btn-sm" onClick={() => setDeleting(row)} title="Delete" aria-label={`Delete ${row.ItemName}`}>
          <i className="bx bx-trash" aria-hidden="true"></i>
        </button>
      </div>
    ) },
  ]

  const suppliers = [...new Set(items.map(i => i.SupplierName))].sort()

  const lowest = [...lowStockItems].sort((a, b) => a.Count - b.Count).slice(0, 3)
  const closeAdd = () => { setShowAddModal(false); setSupplierIsNew(false) }
  const closeMigrate = () => { setMigrateModal(null); setMigrateQty('') }

  return (
    <>
      <PageHeader title="Inventory" description="What you have, where it is and what is running out">
        <button type="button" onClick={loadInventory} className="btn btn-secondary" disabled={loading}>
          <i className="bx bx-refresh" aria-hidden="true"></i>
          Refresh
        </button>
        <button type="button" onClick={() => setShowAddModal(true)} className="btn">
          <i className="bx bx-plus" aria-hidden="true"></i>
          Add stock
        </button>
      </PageHeader>

      <div className="tiles tiles-3" style={{ marginBottom: 24 }}>
        <section className="tile">
          <div className="tile-head"><h2>Units in stock</h2></div>
          <Figure value={unitsIn(items)} format={number} />
          <p className="muted">Across {number(new Set(items.map(i => i.SKU)).size)} products</p>
          <div className="tile-foot">
            <SplitBar first={{ label: 'Store', value: unitsIn(storeItems) }} second={{ label: 'Warehouse', value: unitsIn(warehouseItems) }} />
          </div>
        </section>
        <section className="tile tile-accent">
          <div className="tile-head"><h2>Retail value</h2></div>
          <Figure value={valueOf(items)} format={money} />
          <p className="muted">If everything sold at full price. Share by location:</p>
          <div className="tile-foot">
            <SplitBar
              first={{ label: 'Store', value: valueOf(storeItems) }}
              second={{ label: 'Warehouse', value: valueOf(warehouseItems) }}
            />
          </div>
        </section>
        <section className="tile tile-ink">
          <div className="tile-head"><h2>Running low</h2></div>
          <Figure value={lowStockItems.length} format={number} />
          <p className="muted">{lowStockItems.length === 1 ? 'product has' : 'products have'} fewer than {LOW_STOCK} units left</p>
          <div className="tile-foot stack" style={{ gap: 14 }}>
            {lowest.map(item => (
              <div key={`${item.SKU}-${item.Location}`}>
                <p className="share-line"><span>{item.ItemName}</span><span>{item.Count}/{LOW_STOCK}</span></p>
                <Meter value={item.Count} max={LOW_STOCK} cells={LOW_STOCK} label={`${item.Count} left in ${item.Location}`} />
              </div>
            ))}
            {lowStockItems.length > lowest.length && <p className="muted">and {lowStockItems.length - lowest.length} more, marked in the list below</p>}
          </div>
        </section>
      </div>

      <div className="toolbar" style={{ alignItems: 'center' }}>
        <TabNav tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} label="Stock location" />
        <SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search by item, SKU, category or supplier" />
      </div>

      <section className="panel">
        <DataTable
          columns={columns}
          data={visibleItems}
          loading={loading}
          emptyMessage={searchTerm ? 'No items match your search' : 'No stock here yet'}
          maxHeight="max(420px, calc(100vh - 250px))"
        />
      </section>

      {showAddModal && (
        <Modal title="Add stock" onClose={closeAdd}>
          <form onSubmit={handleAdd}>
            <div className="form-grid">
              <Field label="Item name"><input name="itemname" required /></Field>
              <Field label="SKU"><input name="sku" placeholder="e.g. SUIT-005" required /></Field>
              <Field label="Category (optional)"><input name="category" placeholder="General" /></Field>
              <Field label="Location">
                <select name="location" defaultValue="Store">
                  <option>Store</option>
                  <option>Warehouse</option>
                </select>
              </Field>
              <Field label="Units"><input name="count" type="number" min="1" required /></Field>
              <Field label="Selling price (SAR)"><input name="price" type="number" step="0.01" min="0" placeholder="0.00" /></Field>
              <Field label="Total cost (SAR)"><input name="cost" type="number" step="0.01" min="0" placeholder="0.00" /></Field>
              <Field label="Amount paid (SAR)"><input name="amountPaid" type="number" step="0.01" min="0" placeholder="0.00" /></Field>
              <Field label="Supplier" className="span-all">
                <select name="supplierSelect" defaultValue={suppliers.length ? suppliers[0] : ''} onChange={e => setSupplierIsNew(e.target.value === '__new__')}>
                  {suppliers.length === 0 && <option value="">Choose a supplier</option>}
                  {suppliers.map(s => <option key={s} value={s}>{s}</option>)}
                  <option value="__new__">Add a new supplier…</option>
                </select>
              </Field>
              {supplierIsNew && (
                <Field label="New supplier name" className="span-all"><input name="supplierNew" autoFocus /></Field>
              )}
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={closeAdd}>Cancel</button>
              <button type="submit" className="btn">Add stock</button>
            </div>
          </form>
        </Modal>
      )}

      {editing && <InventoryEditModal initial={editing} onClose={() => setEditing(null)} onSaved={loadInventory} />}

      {deleting && (
        <ConfirmModal title={`Delete ${deleting.ItemName}?`} onClose={() => setDeleting(null)} onConfirm={() => handleDelete(deleting)}>
          {deleting.SKU} and its {deleting.Count} units in the {deleting.Location.toLowerCase()} will be removed from inventory. This can’t be undone.
        </ConfirmModal>
      )}

      {migrateModal && (
        <Modal title="Move to store" onClose={closeMigrate} size="sm">
          <form onSubmit={confirmMigrate}>
            <p style={{ marginBottom: 16 }}>
              <strong>{migrateModal.ItemName}</strong> <span className="sku">{migrateModal.SKU}</span><br />
              <span className="muted">{migrateModal.Count} units in the warehouse</span>
            </p>
            <Field label="Units to move">
              <input type="number" min="1" max={migrateModal.Count} value={migrateQty} onChange={e => setMigrateQty(e.target.value)} required />
            </Field>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={closeMigrate}>Cancel</button>
              <button type="submit" className="btn">Move to store</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
