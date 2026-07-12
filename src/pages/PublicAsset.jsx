import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { classifyIssue } from '../lib/classifyIssue'
import { generateIssueNumber } from '../lib/generateIssueNumber'
import { findAvailableTechnician } from '../lib/assignTechnician'

// Public page: /asset/:asset_code
// IMPORTANT: this route is NOT wrapped in ProtectedRoute in App.jsx.
// Anyone who scans the QR code lands here without logging in — by design.
// Only "safe" fields are shown (no internal notes, no cost, no technician info).

const STATUS_STYLES = {
  Operational: 'bg-green-100 text-green-700',
  'Issue Reported': 'bg-yellow-100 text-yellow-700',
  'Under Inspection': 'bg-yellow-100 text-yellow-700',
  'Under Maintenance': 'bg-yellow-100 text-yellow-700',
  'Out of Service': 'bg-red-100 text-red-700',
  Retired: 'bg-slate-200 text-slate-600',
}

export default function PublicAsset() {
  const { asset_code } = useParams()

  const [asset, setAsset] = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  // report flow: 'closed' -> 'form' -> 'review' -> 'success'
  const [step, setStep] = useState('closed')
  const [description, setDescription] = useState('')
  const [reporterName, setReporterName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [suggestion, setSuggestion] = useState(null)
  const [issueNumber, setIssueNumber] = useState('')

  // editable review fields (user can change the auto-suggested values)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('')
  const [priority, setPriority] = useState('')

  useEffect(() => {
    fetchAsset()
  }, [asset_code])

  async function fetchAsset() {
    setLoading(true)
    setNotFound(false)

    const { data, error } = await supabase
      .from('assets')
      .select('*')
      .eq('asset_code', asset_code)
      .single()

    if (error || !data) {
      setNotFound(true)
      setAsset(null)
      setLoading(false)
      return
    }

    setAsset(data)
    await fetchHistory(data.id)
    setLoading(false)
  }

  async function fetchHistory(assetId) {
    const { data } = await supabase
      .from('asset_history')
      .select('*')
      .eq('asset_id', assetId)
      .order('created_at', { ascending: false })
      .limit(5)

    if (data) setHistory(data)
  }

  function startReport() {
    setStep('form')
    setSubmitError('')
  }

  function resetForm() {
    setStep('closed')
    setDescription('')
    setReporterName('')
    setSuggestion(null)
  }

  function handleContinue(e) {
    e.preventDefault()
    if (!description.trim()) return

    const result = classifyIssue(description)
    setSuggestion(result)
    setTitle(result.suggestedTitle)
    setCategory(result.category)
    setPriority(result.priority)
    setStep('review')
  }

  async function handleSubmit() {
    setSubmitting(true)
    setSubmitError('')

    const issue_number = generateIssueNumber()
    const technician = await findAvailableTechnician()

    const { data: insertedIssue, error } = await supabase
      .from('issues')
      .insert({
        issue_number,
        asset_id: asset.id,
        title,
        description,
        category,
        priority,
        status: technician ? 'Assigned' : 'Reported',
        reporter_name: reporterName || null,
        assigned_to: technician ? technician.id : null,
      })
      .select()
      .single()

    if (error) {
      setSubmitError(error.message)
      setSubmitting(false)
      return
    }

    // Business rule: new issue submitted -> asset status becomes "Issue Reported"
    await supabase.from('assets').update({ status: 'Issue Reported' }).eq('id', asset.id)

    await supabase.from('asset_history').insert({
      asset_id: asset.id,
      action: technician
        ? `Issue reported (${issue_number}) — auto-assigned to ${technician.full_name || 'a technician'}`
        : `Issue reported (${issue_number}) — no technician available, awaiting assignment`,
      actor: reporterName || 'Public reporter',
      related_issue_id: insertedIssue.id,
    })

    setIssueNumber(issue_number)
    setSubmitting(false)
    setStep('success')
    fetchAsset()
  }

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Loading...</div>
  }

  if (notFound) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4">
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Asset Not Found</h1>
        <p className="text-slate-600 max-w-sm">
          We couldn't find an asset with this code. Please check the QR code or link and try again.
        </p>
        <Link to="/" className="text-blue-600 hover:underline mt-4">
          Go to homepage
        </Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="max-w-lg mx-auto">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-start justify-between mb-1">
            <h1 className="text-xl font-bold text-slate-900">{asset.name}</h1>
            <span
              className={`text-xs px-2 py-1 rounded font-medium whitespace-nowrap ${
                STATUS_STYLES[asset.status] || 'bg-slate-100 text-slate-600'
              }`}
            >
              {asset.status}
            </span>
          </div>
          <p className="text-sm text-slate-500 mb-4">{asset.asset_code}</p>

          {asset.status === 'Retired' && (
            <div className="bg-slate-100 text-slate-600 text-sm p-2 rounded mb-4">
              This asset has been retired and is no longer in active use.
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-slate-500 mb-1">Category</p>
              <p className="text-slate-900">{asset.category || '—'}</p>
            </div>
            <div>
              <p className="text-slate-500 mb-1">Location</p>
              <p className="text-slate-900">{asset.location || '—'}</p>
            </div>
            <div>
              <p className="text-slate-500 mb-1">Condition</p>
              <p className="text-slate-900">{asset.condition || '—'}</p>
            </div>
            <div>
              <p className="text-slate-500 mb-1">Last Service</p>
              <p className="text-slate-900">{asset.last_service_date || '—'}</p>
            </div>
            <div>
              <p className="text-slate-500 mb-1">Next Service</p>
              <p className="text-slate-900">{asset.next_service_date || '—'}</p>
            </div>
          </div>
        </div>

        {history.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 mt-4">
            <h2 className="font-semibold text-slate-900 mb-3 text-sm">Recent Activity</h2>
            <ul className="space-y-2">
              {history.map((entry) => (
                <li key={entry.id} className="text-xs border-l-2 border-slate-200 pl-3">
                  <p className="text-slate-800">{entry.action}</p>
                  <p className="text-slate-400">{new Date(entry.created_at).toLocaleString()}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Report Issue flow */}
        <div className="mt-4">
          {step === 'closed' && (
            <button
              onClick={startReport}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-3 rounded-xl"
            >
              Report an Issue
            </button>
          )}

          {step === 'form' && (
            <form
              onSubmit={handleContinue}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <h2 className="font-semibold text-slate-900">Describe the problem</h2>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  What's wrong? *
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  rows={4}
                  placeholder="e.g. The AC is leaking water and making a loud noise"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Your name (optional)
                </label>
                <input
                  type="text"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="e.g. Ali"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 border border-slate-300 text-slate-700 py-2 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg font-medium"
                >
                  Continue
                </button>
              </div>
            </form>
          )}

          {step === 'review' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <h2 className="font-semibold text-slate-900">Review before submitting</h2>
                <p className="text-xs text-slate-500 mt-1">
                  These suggestions are generated automatically from your description. Edit anything before submitting.
                </p>
              </div>

              {submitError && (
                <div className="bg-red-50 text-red-700 text-sm p-2 rounded">{submitError}</div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                  <input
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              {suggestion && (
                <div className="bg-slate-50 rounded-lg p-3 text-sm space-y-2">
                  <div>
                    <p className="text-slate-500 text-xs mb-1">Possible causes</p>
                    <ul className="list-disc list-inside text-slate-700">
                      {suggestion.possibleCauses.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-slate-500 text-xs mb-1">Initial checks</p>
                    <ul className="list-disc list-inside text-slate-700">
                      {suggestion.initialChecks.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('form')}
                  className="flex-1 border border-slate-300 text-slate-700 py-2 rounded-lg"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white py-2 rounded-lg font-medium"
                >
                  {submitting ? 'Submitting...' : 'Submit Issue'}
                </button>
              </div>
            </div>
          )}

          {step === 'success' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-3">
              <div className="text-green-600 text-3xl">✓</div>
              <h2 className="font-semibold text-slate-900">Issue Reported</h2>
              <p className="text-sm text-slate-600">
                Your issue number is{' '}
                <span className="font-mono font-semibold">{issueNumber}</span>. A technician will
                review it soon.
              </p>
              <button onClick={resetForm} className="text-blue-600 hover:underline text-sm">
                Report another issue
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
