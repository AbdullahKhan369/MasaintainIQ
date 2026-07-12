import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

// Admin page: /issues
// Shows every issue (any status/priority) plus which technicians are
// currently "on work" (available for auto-assignment). Unassigned issues
// (nobody was available when they were reported) can be assigned manually here.
// Resolved/Closed issues can be expanded to see the technician's maintenance
// notes, parts, cost, and evidence photo (if one was uploaded).

const STATUS_OPTIONS = [
  'All',
  'Reported',
  'Assigned',
  'Inspection Started',
  'Maintenance In Progress',
  'Waiting for Parts',
  'Resolved',
  'Closed',
  'Reopened',
]
const PRIORITY_OPTIONS = ['All', 'Low', 'Medium', 'High', 'Critical']

const PRIORITY_STYLES = {
  Low: 'bg-slate-100 text-slate-600',
  Medium: 'bg-yellow-100 text-yellow-700',
  High: 'bg-orange-100 text-orange-700',
  Critical: 'bg-red-100 text-red-700',
}

export default function Issues() {
  const { profile } = useAuth()

  const [issues, setIssues] = useState([])
  const [technicians, setTechnicians] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('All')
  const [priorityFilter, setPriorityFilter] = useState('All')
  const [assigning, setAssigning] = useState(null)

  // maintenance log details for whichever issue is currently expanded
  const [expandedId, setExpandedId] = useState(null)
  const [maintenanceLogs, setMaintenanceLogs] = useState({}) // issue_id -> array of logs
  const [loadingLogs, setLoadingLogs] = useState(false)

  useEffect(() => {
    fetchIssues()
    fetchTechnicians()
  }, [])

  async function fetchIssues() {
    setLoading(true)
    const { data, error } = await supabase
      .from('issues')
      .select('*, assets(name, asset_code)')
      .order('created_at', { ascending: false })

    if (!error && data) setIssues(data)
    setLoading(false)
  }

  async function fetchTechnicians() {
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, available')
      .eq('role', 'technician')

    if (data) setTechnicians(data)
  }

  function getTechnician(id) {
    return technicians.find((t) => t.id === id) || null
  }

  async function assignTo(issue, technicianId) {
    setAssigning(issue.id)

    await supabase
      .from('issues')
      .update({ assigned_to: technicianId, status: 'Assigned' })
      .eq('id', issue.id)

    await supabase.from('asset_history').insert({
      asset_id: issue.asset_id,
      action: `Issue ${issue.issue_number} manually assigned by admin`,
      actor: profile?.full_name || 'Admin',
      related_issue_id: issue.id,
    })

    setAssigning(null)
    fetchIssues()
  }

  // Fetches maintenance_logs for one issue (notes, parts, cost, evidence photo)
  // and toggles the expanded/collapsed view.
  async function toggleExpand(issue) {
    if (expandedId === issue.id) {
      setExpandedId(null)
      return
    }

    setExpandedId(issue.id)

    if (!maintenanceLogs[issue.id]) {
      setLoadingLogs(true)
      const { data, error } = await supabase
        .from('maintenance_logs')
        .select('*')
        .eq('issue_id', issue.id)
        .order('created_at', { ascending: false })

      if (!error && data) {
        setMaintenanceLogs((prev) => ({ ...prev, [issue.id]: data }))
      }
      setLoadingLogs(false)
    }
  }

  const filtered = issues.filter((issue) => {
    const matchStatus = statusFilter === 'All' || issue.status === statusFilter
    const matchPriority = priorityFilter === 'All' || issue.priority === priorityFilter
    return matchStatus && matchPriority
  })

  // Only admins should see this page.
  if (profile && profile.role !== 'admin') {
    return <div className="p-8 text-slate-600">Only admins can view this page.</div>
  }

  return (
    <div className="p-4 sm:p-8 max-w-5xl">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">All Issues</h1>

      {/* Technician availability panel */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-6">
        <h2 className="text-sm font-semibold text-slate-700 mb-3">Technician Availability</h2>
        <div className="flex flex-wrap gap-2">
          {technicians.map((tech) => (
            <span
              key={tech.id}
              className={`text-xs px-3 py-1.5 rounded-full ${
                tech.available ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'
              }`}
            >
              {tech.available ? '🟢' : '⚪'} {tech.full_name || 'Unnamed'}
            </span>
          ))}
          {technicians.length === 0 && (
            <span className="text-xs text-slate-400">No technicians yet.</span>
          )}
        </div>
      </div>

      <div className="flex gap-3 mb-6 flex-wrap">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
        >
          {PRIORITY_OPTIONS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="text-slate-500">Loading...</p>
      ) : filtered.length === 0 ? (
        <p className="text-slate-500">No issues found.</p>
      ) : (
        <div className="space-y-3">
          {filtered.map((issue) => {
            const assignedTech = issue.assigned_to ? getTechnician(issue.assigned_to) : null
            const isResolved = ['Resolved', 'Closed'].includes(issue.status)
            const isExpanded = expandedId === issue.id
            const logs = maintenanceLogs[issue.id] || []

            return (
              <div key={issue.id} className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="flex items-start justify-between mb-2 gap-2 flex-wrap">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 break-words">{issue.title}</p>
                    <p className="text-xs text-slate-500 break-words">
                      {issue.issue_number} · {issue.assets?.name} ({issue.assets?.asset_code})
                    </p>
                  </div>
                  <span
                    className={`text-xs px-2 py-1 rounded font-medium whitespace-nowrap ${
                      PRIORITY_STYLES[issue.priority] || 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {issue.priority}
                  </span>
                </div>

                <p className="text-sm text-slate-700 mb-3">{issue.description}</p>

                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded">
                    {issue.status}
                  </span>

                  {assignedTech ? (
                    <span className="text-xs text-slate-500">
                      Assigned to {assignedTech.full_name}
                      {assignedTech.available ? ' (on work)' : ' (off work)'}
                    </span>
                  ) : (
                    <select
                      defaultValue=""
                      disabled={assigning === issue.id}
                      onChange={(e) => e.target.value && assignTo(issue, e.target.value)}
                      className="text-xs border border-slate-300 rounded-lg px-2 py-1"
                    >
                      <option value="" disabled>
                        Assign to...
                      </option>
                      {technicians.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.full_name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Only resolved/closed issues have maintenance details to show */}
                {isResolved && (
                  <div className="mt-3 pt-3 border-t border-slate-100">
                    <button
                      onClick={() => toggleExpand(issue)}
                      className="text-xs text-blue-600 hover:underline"
                    >
                      {isExpanded ? 'Hide maintenance details ▲' : 'View maintenance details ▼'}
                    </button>

                    {isExpanded && (
                      <div className="mt-3 bg-slate-50 rounded-lg p-3 space-y-3">
                        {loadingLogs ? (
                          <p className="text-xs text-slate-500">Loading...</p>
                        ) : logs.length === 0 ? (
                          <p className="text-xs text-slate-500">No maintenance record found.</p>
                        ) : (
                          logs.map((log) => (
                            <div key={log.id} className="text-sm space-y-2">
                              <div>
                                <p className="text-xs text-slate-500 mb-0.5">Maintenance note</p>
                                <p className="text-slate-800">{log.notes}</p>
                              </div>
                              <div className="grid grid-cols-2 gap-3 text-xs">
                                <div>
                                  <p className="text-slate-500 mb-0.5">Parts used</p>
                                  <p className="text-slate-800">{log.parts_used || '—'}</p>
                                </div>
                                <div>
                                  <p className="text-slate-500 mb-0.5">Cost</p>
                                  <p className="text-slate-800">{log.cost ?? 0}</p>
                                </div>
                              </div>
                              {log.evidence_url ? (
                                <div>
                                  <p className="text-xs text-slate-500 mb-1">Evidence photo</p>
                                  <a href={log.evidence_url} target="_blank" rel="noopener noreferrer">
                                    <img
                                      src={log.evidence_url}
                                      alt="Maintenance evidence"
                                      className="max-w-[200px] rounded-lg border border-slate-200"
                                    />
                                  </a>
                                </div>
                              ) : (
                                <p className="text-xs text-slate-400">No evidence photo uploaded.</p>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
