import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'

// Technician's own page: /my-issues
// - Toggle "on work" / "off work" -> controls whether new public issue reports
//   get auto-assigned to this technician (see lib/assignTechnician.js).
// - Shows only issues where assigned_to = this technician's own profile id.
// - Lets them move status forward step by step, and resolve with a required note
//   and an optional evidence photo (uploaded to Supabase Storage).

const STATUS_FLOW = {
  Assigned: 'Inspection Started',
  'Inspection Started': 'Maintenance In Progress',
  'Maintenance In Progress': 'Waiting for Parts',
  'Waiting for Parts': 'Maintenance In Progress',
}

const ASSET_STATUS_FOR_ISSUE_STATUS = {
  'Inspection Started': 'Under Inspection',
  'Maintenance In Progress': 'Under Maintenance',
  'Waiting for Parts': 'Under Maintenance',
}

const PRIORITY_STYLES = {
  Low: 'bg-slate-100 text-slate-600',
  Medium: 'bg-yellow-100 text-yellow-700',
  High: 'bg-orange-100 text-orange-700',
  Critical: 'bg-red-100 text-red-700',
}

export default function MyIssues() {
  const { profile, user } = useAuth()
  const navigate = useNavigate()

  const [available, setAvailable] = useState(true)
  const [savingAvailability, setSavingAvailability] = useState(false)
  const [issues, setIssues] = useState([])
  const [loading, setLoading] = useState(true)

  const [resolvingId, setResolvingId] = useState(null)
  const [note, setNote] = useState('')
  const [partsUsed, setPartsUsed] = useState('')
  const [cost, setCost] = useState('')
  const [evidenceFile, setEvidenceFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (profile) setAvailable(profile.available ?? true)
  }, [profile])

  useEffect(() => {
    if (user) fetchIssues()
  }, [user])

  async function fetchIssues() {
    setLoading(true)
    const { data, error } = await supabase
      .from('issues')
      .select('*, assets(name, asset_code, location)')
      .eq('assigned_to', user.id)
      .order('created_at', { ascending: false })

    if (!error && data) setIssues(data)
    setLoading(false)
  }

  async function toggleAvailability() {
    const next = !available
    setSavingAvailability(true)

    const { error } = await supabase.from('profiles').update({ available: next }).eq('id', user.id)

    if (!error) setAvailable(next)
    setSavingAvailability(false)
  }

  async function advanceStatus(issue) {
    const nextStatus = STATUS_FLOW[issue.status]
    if (!nextStatus) return

    await supabase.from('issues').update({ status: nextStatus }).eq('id', issue.id)

    const assetStatus = ASSET_STATUS_FOR_ISSUE_STATUS[nextStatus]
    if (assetStatus) {
      await supabase.from('assets').update({ status: assetStatus }).eq('id', issue.asset_id)
    }

    await supabase.from('asset_history').insert({
      asset_id: issue.asset_id,
      action: `Issue ${issue.issue_number} status changed to ${nextStatus}`,
      actor: profile?.full_name || 'Technician',
      related_issue_id: issue.id,
    })

    fetchIssues()
  }

  function openResolve(issue) {
    setResolvingId(issue.id)
    setNote('')
    setPartsUsed('')
    setCost('')
    setEvidenceFile(null)
    setError('')
  }

  // Uploads the chosen file to the "evidence" Supabase Storage bucket and
  // returns its public URL, or null if no file was chosen.
  async function uploadEvidence(issueId) {
    if (!evidenceFile) return null

    const fileExt = evidenceFile.name.split('.').pop()
    const filePath = `${issueId}-${Date.now()}.${fileExt}`

    const { error: uploadError } = await supabase.storage
      .from('evidence')
      .upload(filePath, evidenceFile)

    if (uploadError) {
      throw new Error(`Evidence upload failed: ${uploadError.message}`)
    }

    const { data } = supabase.storage.from('evidence').getPublicUrl(filePath)
    return data.publicUrl
  }

  async function submitResolve(issue) {
    if (!note.trim()) {
      setError('A maintenance note is required to resolve an issue.')
      return
    }

    setSaving(true)
    setError('')

    let evidenceUrl = null
    try {
      evidenceUrl = await uploadEvidence(issue.id)
    } catch (uploadErr) {
      setError(uploadErr.message)
      setSaving(false)
      return
    }

    const { error: logError } = await supabase.from('maintenance_logs').insert({
      issue_id: issue.id,
      technician_id: user.id,
      notes: note,
      parts_used: partsUsed || null,
      cost: cost ? Number(cost) : 0,
      evidence_url: evidenceUrl,
    })

    if (logError) {
      setError(logError.message)
      setSaving(false)
      return
    }

    await supabase.from('issues').update({ status: 'Resolved' }).eq('id', issue.id)
    await supabase.from('assets').update({ status: 'Operational' }).eq('id', issue.asset_id)
    await supabase.from('asset_history').insert({
      asset_id: issue.asset_id,
      action: `Issue ${issue.issue_number} resolved`,
      actor: profile?.full_name || 'Technician',
      related_issue_id: issue.id,
    })

    setSaving(false)
    setResolvingId(null)
    navigate('/dashboard')
  }

  const activeIssues = issues.filter((i) => !['Resolved', 'Closed'].includes(i.status))
  const pastIssues = issues.filter((i) => ['Resolved', 'Closed'].includes(i.status))

  return (
    <div className="p-4 sm:p-8 max-w-3xl">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-slate-900">My Issues</h1>
        <button
          onClick={toggleAvailability}
          disabled={savingAvailability}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${
            available
              ? 'bg-green-100 text-green-700 hover:bg-green-200'
              : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
          }`}
        >
          {available ? '🟢 On Work — accepting new issues' : '⚪ Off Work — not accepting new issues'}
        </button>
      </div>

      {loading ? (
        <p className="text-slate-500">Loading...</p>
      ) : activeIssues.length === 0 ? (
        <p className="text-slate-500">No active issues assigned to you right now.</p>
      ) : (
        <div className="space-y-4">
          {activeIssues.map((issue) => (
            <div key={issue.id} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-start justify-between mb-2 gap-2">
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

              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded">
                  Status: {issue.status}
                </span>

                {STATUS_FLOW[issue.status] && (
                  <button
                    onClick={() => advanceStatus(issue)}
                    className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg"
                  >
                    Move to "{STATUS_FLOW[issue.status]}"
                  </button>
                )}

                {['Inspection Started', 'Maintenance In Progress', 'Waiting for Parts'].includes(
                  issue.status
                ) && (
                  <button
                    onClick={() => openResolve(issue)}
                    className="text-xs bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg"
                  >
                    Resolve
                  </button>
                )}
              </div>

              {resolvingId === issue.id && (
                <div className="mt-4 bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
                  {error && (
                    <div className="bg-red-50 text-red-700 text-sm p-2 rounded">{error}</div>
                  )}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Maintenance note (required)
                    </label>
                    <textarea
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      rows={3}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      placeholder="What did you do to fix this?"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Parts used
                      </label>
                      <input
                        value={partsUsed}
                        onChange={(e) => setPartsUsed(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Cost</label>
                      <input
                        type="number"
                        min="0"
                        value={cost}
                        onChange={(e) => setCost(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Evidence photo (optional)
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setEvidenceFile(e.target.files?.[0] || null)}
                      className="w-full text-sm text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-200 file:text-slate-700 file:text-xs"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setResolvingId(null)}
                      className="flex-1 border border-slate-300 text-slate-700 py-1.5 rounded-lg text-sm"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => submitResolve(issue)}
                      disabled={saving}
                      className="flex-1 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white py-1.5 rounded-lg text-sm font-medium"
                    >
                      {saving ? 'Saving...' : 'Save & Resolve'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {pastIssues.length > 0 && (
        <div className="mt-8">
          <h2 className="text-sm font-semibold text-slate-500 mb-3">Resolved / Closed</h2>
          <div className="space-y-2">
            {pastIssues.map((issue) => (
              <div
                key={issue.id}
                className="bg-white border border-slate-200 rounded-lg p-3 text-sm flex justify-between"
              >
                <span className="text-slate-700">{issue.title}</span>
                <span className="text-slate-400">{issue.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
