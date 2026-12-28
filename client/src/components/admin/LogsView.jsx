import React, { useEffect, useMemo, useState } from 'react'
import DataTable from '../shared/DataTable'
import Field from '../shared/Field'
import PageHeader from '../shared/PageHeader'
import Person from '../shared/Person'
import { getLogs } from '../../utils/api'
import { dateTime, dayKey, groupBy, longDay } from '../../utils/format'
import { useToast } from '../../ToastContext'

const SORTS = {
  newest: () => 0, // the order they arrive in
  oldest: (a, b) => a.id - b.id,
  user: (a, b) => a.name.localeCompare(b.name),
  action: (a, b) => a.action.localeCompare(b.action),
}
const GROUPS = {
  user: log => log.name,
  action: log => log.action,
  date: log => longDay(dayKey(log.timestamp)),
}
const COLUMNS = [
  { key: 'timestamp', label: 'Time', className: 'nowrap', render: dateTime },
  { key: 'name', label: 'User', className: 'strong', render: v => <Person name={v} /> },
  { key: 'role', label: 'Role', render: v => <span className={`pill ${v === 'Admin' ? 'pill-primary' : ''}`}>{v}</span> },
  { key: 'action', label: 'Action' },
]

export default function LogsView(){
  const [logs, setLogs] = useState(null)
  const [user, setUser] = useState('all')
  const [sort, setSort] = useState('newest')
  const [group, setGroup] = useState('none')
  const toast = useToast()

  useEffect(() => {
    getLogs({ limit: 500 }).then(setLogs, () => {
      setLogs([])
      toast.showError('Failed to load activity')
    })
  }, [])

  const users = useMemo(() => [...new Set(logs?.map(log => log.name))].sort(), [logs])
  const shown = useMemo(() => (logs || []).filter(log => user === 'all' || log.name === user).sort(SORTS[sort]), [logs, user, sort])

  return (
    <>
      <PageHeader title="Activity" description="Sign-ins, sales and stock changes, recorded automatically." />

      <div className="toolbar">
        <Field label="User">
          <select value={user} onChange={e => setUser(e.target.value)}>
            <option value="all">All users</option>
            {users.map(name => <option key={name}>{name}</option>)}
          </select>
        </Field>
        <Field label="Sort by">
          <select value={sort} onChange={e => setSort(e.target.value)}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="user">User, A to Z</option>
            <option value="action">Action, A to Z</option>
          </select>
        </Field>
        <Field label="Group by">
          <select value={group} onChange={e => setGroup(e.target.value)}>
            <option value="none">No grouping</option>
            <option value="user">User</option>
            <option value="action">Action</option>
            <option value="date">Date</option>
          </select>
        </Field>
        {logs && <span className="toolbar-note">Showing {shown.length} of {logs.length} entries</span>}
      </div>

      <section className="panel">
        {group === 'none' || shown.length === 0 ? (
          <DataTable columns={COLUMNS} data={shown} loading={!logs} emptyMessage="No activity yet" maxHeight="max(420px, calc(100vh - 270px))" />
        ) : groupBy(shown, GROUPS[group]).map(([name, items]) => (
          <div key={name} className="group">
            <div className="group-head">
              <h3>{name}</h3>
              <span className="muted">{items.length} {items.length === 1 ? 'entry' : 'entries'}</span>
            </div>
            <DataTable columns={COLUMNS} data={items} maxHeight="400px" />
          </div>
        ))}
      </section>
    </>
  )
}
