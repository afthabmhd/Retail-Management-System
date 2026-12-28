import React, { useEffect, useState } from 'react'
import DataTable from '../shared/DataTable'
import Modal from '../shared/Modal'
import ConfirmModal from '../shared/ConfirmModal'
import PageHeader from '../shared/PageHeader'
import Field from '../shared/Field'
import Person from '../shared/Person'
import { getUsers, getLogs, createUser, deleteUser } from '../../utils/api'
import { useAuth } from '../../auth'
import { useToast } from '../../ToastContext'
import { dateTime } from '../../utils/format'

export default function UsersView(){
  const [users, setUsers] = useState([])
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedUserLogs, setSelectedUserLogs] = useState(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [deleting, setDeleting] = useState(null)
  const auth = useAuth()
  const toast = useToast()

  useEffect(() => {
    loadData()
  }, [])

  async function loadData(){
    setLoading(true)
    try{
      const [usersRes, logsRes] = await Promise.all([
        getUsers(),
        getLogs({ limit: 500 })
      ])
      setUsers(usersRes)
      setLogs(logsRes)
    }catch(err){
      toast.showError('Failed to load users')
    }finally{ setLoading(false) }
  }

  async function handleCreate(e){
    e.preventDefault()
    const form = e.target
    const name = form.name.value.trim()
    const username = form.username.value.trim()
    const password = form.password.value
    try{
      await createUser({ name, username, password, role: 'Sales' })
      await loadData()
      setShowAddModal(false)
      toast.showSuccess('User created')
    }catch(err){
      toast.showError('Failed to create user: ' + err.message)
    }
  }

  async function handleDelete(id){
    try{
      await deleteUser(id)
      setUsers(prev => prev.filter(u=>u.id !== id))
      toast.showSuccess('User deleted')
    }catch(e){
      toast.showError('Failed to delete user: ' + e.message)
    }
  }

  const userColumns = [
    { key: 'name', label: 'Name', className: 'strong', render: v => <Person name={v} /> },
    { key: 'username', label: 'Username' },
    { key: 'role', label: 'Role', render: v => <span className={`pill ${v === 'Admin' ? 'pill-primary' : ''}`}>{v}</span> },
    { key: '__actions', label: '', render: (v, row) => (
      <div className="row-actions">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedUserLogs(row.name)}>View activity</button>
        {row.id !== auth.user?.id && (
          <button type="button" className="btn btn-remove btn-icon btn-sm" onClick={() => setDeleting(row)} title="Delete" aria-label={`Delete ${row.name}`}>
            <i className="bx bx-trash" aria-hidden="true"></i>
          </button>
        )}
      </div>
    ) },
  ]

  const logColumns = [
    { key: 'timestamp', label: 'Time', className: 'nowrap', render: dateTime },
    { key: 'action', label: 'Action' },
  ]

  return (
    <>
      <PageHeader title="Users" description="People who can sign in to the dashboard or the point of sale.">
        <button type="button" className="btn" onClick={() => setShowAddModal(true)}>
          <i className="bx bx-plus" aria-hidden="true"></i>
          Add user
        </button>
      </PageHeader>

      <section className="panel">
        <DataTable columns={userColumns} data={users} loading={loading} emptyMessage="No users found" />
      </section>

      {selectedUserLogs && (
        <Modal title={`Activity: ${selectedUserLogs}`} onClose={() => setSelectedUserLogs(null)}>
          <div style={{ margin: '-22px -24px -24px' }}>
            <DataTable columns={logColumns} data={logs.filter(log => log.name === selectedUserLogs)} emptyMessage={`No activity recorded for ${selectedUserLogs}`} maxHeight="60vh" />
          </div>
        </Modal>
      )}

      {showAddModal && (
        <Modal title="Add user" onClose={() => setShowAddModal(false)} size="sm">
          <form onSubmit={handleCreate}>
            <div className="stack" style={{ gap: 16 }}>
              <Field label="Full name"><input name="name" required /></Field>
              <Field label="Username"><input name="username" autoComplete="off" autoCapitalize="none" required /></Field>
              <Field label="Password"><input name="password" type="password" autoComplete="new-password" required /></Field>
              <p className="muted">New users get the Sales role, which opens the point of sale only.</p>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
              <button type="submit" className="btn">Add user</button>
            </div>
          </form>
        </Modal>
      )}

      {deleting && (
        <ConfirmModal title={`Delete ${deleting.name}?`} onClose={() => setDeleting(null)} onConfirm={() => handleDelete(deleting.id)}>
          {deleting.username} will no longer be able to sign in. This can’t be undone.
        </ConfirmModal>
      )}
    </>
  )
}
