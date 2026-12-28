import React, { useEffect, useState } from 'react'
import DataTable from '../shared/DataTable'
import Modal from '../shared/Modal'
import ConfirmModal from '../shared/ConfirmModal'
import PageHeader from '../shared/PageHeader'
import Field from '../shared/Field'
import Person from '../shared/Person'
import { createCustomer, deleteCustomer, getCustomers } from '../../utils/api'
import { useToast } from '../../ToastContext'
import { money, number } from '../../utils/format'

export default function CustomersView(){
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [deleting, setDeleting] = useState(null)
  const toast = useToast()

  useEffect(() => {
    getCustomers()
      .then(setCustomers, () => toast.showError('Failed to load customers'))
      .finally(() => setLoading(false))
  }, [])

  async function addCustomer(e){
    e.preventDefault()
    const { name, phone, email } = Object.fromEntries(new FormData(e.target))
    try{
      const { custId } = await createCustomer({ name, phone, email })
      setCustomers(prev => [{ custId, name, phone, email, loyaltyPoints: 0 }, ...prev])
      setShowAddModal(false)
      toast.showSuccess('Customer created')
    }catch(err){
      toast.showError('Failed to create customer: ' + err.message)
    }
  }

  async function handleDelete(id){
    try{
      await deleteCustomer(id)
      setCustomers(prev => prev.filter(c => c.custId !== id))
      toast.showSuccess('Customer deleted')
    }catch(e){
      toast.showError('Failed to delete customer: ' + e.message)
    }
  }

  const columns = [
    { key: 'custId', label: 'ID', render: v => `#${v}` },
    { key: 'name', label: 'Name', className: 'strong', render: v => <Person name={v} /> },
    { key: 'phone', label: 'Phone', className: 'nowrap', render: v => v || '–' },
    { key: 'email', label: 'Email', render: v => v || '–' },
    { key: 'loyaltyPoints', label: 'Points', className: 'num strong', render: number },
    { key: '__value', label: 'Points value', className: 'num', render: (v, row) => money(row.loyaltyPoints * 0.1) },
    { key: '__actions', label: '', render: (v, row) => (
      <div className="row-actions">
        <button type="button" className="btn btn-remove btn-icon btn-sm" onClick={() => setDeleting(row)} title="Delete" aria-label={`Delete ${row.name}`}>
          <i className="bx bx-trash" aria-hidden="true"></i>
        </button>
      </div>
    ) },
  ]

  return (
    <>
      <PageHeader title="Customers" description="Loyalty members earn 1 point per SAR 1 spent. 10 points are worth SAR 1.">
        <button type="button" className="btn" onClick={() => setShowAddModal(true)}>
          <i className="bx bx-plus" aria-hidden="true"></i>
          Add customer
        </button>
      </PageHeader>

      <section className="panel">
        <DataTable columns={columns} data={customers} loading={loading} emptyMessage="No loyalty customers yet" maxHeight="max(420px, calc(100vh - 190px))" />
      </section>

      {showAddModal && (
        <Modal title="Add customer" onClose={() => setShowAddModal(false)} size="sm">
          <form onSubmit={addCustomer}>
            <div className="stack" style={{ gap: 16 }}>
              <Field label="Name"><input name="name" required /></Field>
              <Field label="Phone (optional)"><input name="phone" type="tel" /></Field>
              <Field label="Email (optional)"><input name="email" type="email" /></Field>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
              <button type="submit" className="btn">Add customer</button>
            </div>
          </form>
        </Modal>
      )}

      {deleting && (
        <ConfirmModal title={`Delete ${deleting.name}?`} onClose={() => setDeleting(null)} onConfirm={() => handleDelete(deleting.custId)}>
          Their {number(deleting.loyaltyPoints)} loyalty points will be lost. This can’t be undone.
        </ConfirmModal>
      )}
    </>
  )
}
