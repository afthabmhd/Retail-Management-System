import React, { useState } from 'react'
import Modal from '../shared/Modal'
import Field from '../shared/Field'
import { updateInventory } from '../../utils/api'
import { useToast } from '../../ToastContext'

export default function InventoryEditModal({ initial, onClose, onSaved }){
  const [form, setForm] = useState(initial)
  const [loading, setLoading] = useState(false)
  const toast = useToast()

  function change(k,v){ setForm(prev=>({ ...prev, [k]: v })) }

  async function save(e){
    e.preventDefault()
    setLoading(true)
    try{
      const payload = {
        ItemName: form.ItemName,
        Category: form.Category,
        Count: parseInt(form.Count,10) || 0,
        Location: form.Location,
        Price: parseFloat(form.Price) || 0,
        SupplierName: form.SupplierName
      }
      await updateInventory(initial.SKU, initial.Location, payload)
      toast.showSuccess('Changes saved')
      onSaved()
      onClose()
    }catch(err){
      toast.showError('Failed to update inventory: ' + err.message)
    }finally{ setLoading(false) }
  }

  return (
    <Modal title={`Edit ${initial.SKU}`} onClose={onClose}>
      <form onSubmit={save}>
        <div className="form-grid">
          <Field label="Item name"><input value={form.ItemName} onChange={e => change('ItemName', e.target.value)} required /></Field>
          <Field label="Category"><input value={form.Category} onChange={e => change('Category', e.target.value)} required /></Field>
          <Field label="Units"><input type="number" min="0" value={form.Count} onChange={e => change('Count', e.target.value)} required /></Field>
          <Field label="Location">
            <select value={form.Location} onChange={e => change('Location', e.target.value)} required>
              <option>Store</option>
              <option>Warehouse</option>
            </select>
          </Field>
          <Field label="Price (SAR)"><input type="number" step="0.01" min="0" value={form.Price} onChange={e => change('Price', e.target.value)} required /></Field>
          <Field label="Supplier"><input value={form.SupplierName} onChange={e => change('SupplierName', e.target.value)} required /></Field>
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn" disabled={loading}>{loading ? 'Saving…' : 'Save changes'}</button>
        </div>
      </form>
    </Modal>
  )
}
