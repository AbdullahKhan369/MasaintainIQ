import { Link } from 'react-router-dom'

// Public landing page. Two separate paths on purpose:
// - "Scan Asset QR Code" -> for the public (no account, no role — this is
//   the Reporter/Public User path from the hackathon brief).
// - "Staff Login" -> for Admin/Technician accounts only.
const STEPS = [
  {
    number: '1',
    icon: '📷',
    title: 'Scan',
    description: "Scan the QR code stuck on any asset — no app or account needed.",
  },
  {
    number: '2',
    icon: '📝',
    title: 'Report',
    description: 'Describe what\'s wrong in plain words and submit it in seconds.',
  },
  {
    number: '3',
    icon: '🔧',
    title: 'Track',
    description: 'A technician gets assigned automatically and the fix gets logged.',
  },
]

const FEATURES = [
  {
    icon: '🪪',
    title: 'Digital Asset Identity',
    description: 'Every asset gets its own code, history, and status at a glance.',
  },
  {
    icon: '📱',
    title: 'QR Access',
    description: 'Anyone can pull up an asset instantly by scanning its label.',
  },
  {
    icon: '📋',
    title: 'Issue Tracking',
    description: 'Reports flow straight to the right technician automatically.',
  },
  {
    icon: '🗂️',
    title: 'Permanent History',
    description: 'Every status change and repair is recorded, forever.',
  },
]

export default function Home() {
  return (
    <div className="px-4">
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-center">
        <h1 className="text-4xl font-bold text-slate-900 mb-3">MaintainIQ</h1>
        <p className="text-slate-600 max-w-md mb-8">
          Scan. Report. Diagnose. Maintain. A digital identity for every asset you manage.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            to="/scan"
            className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-2.5 rounded-lg font-medium"
          >
            📷 Scan Asset QR Code
          </Link>
          <Link
            to="/login"
            className="border border-slate-300 hover:bg-slate-50 text-slate-700 px-6 py-2.5 rounded-lg font-medium"
          >
            Staff Login
          </Link>
        </div>

        <p className="text-slate-400 text-xs mt-6 max-w-sm">
          Scanning an asset's QR code lets anyone view its status and report an issue — no account
          needed.
        </p>
      </div>

      {/* How it works */}
      <div className="max-w-4xl mx-auto py-10 border-t border-slate-200">
        <h2 className="text-xl font-bold text-slate-900 text-center mb-8">How it works</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {STEPS.map((step) => (
            <div key={step.number} className="text-center px-2">
              <div className="w-12 h-12 rounded-full bg-slate-900 text-white flex items-center justify-center text-lg font-bold mx-auto mb-3">
                {step.number}
              </div>
              <p className="text-2xl mb-1">{step.icon}</p>
              <p className="font-semibold text-slate-900 mb-1">{step.title}</p>
              <p className="text-sm text-slate-500">{step.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Why MaintainIQ */}
      <div className="max-w-4xl mx-auto py-10 border-t border-slate-200 mb-6">
        <h2 className="text-xl font-bold text-slate-900 text-center mb-8">Why MaintainIQ</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="bg-white border border-slate-200 rounded-xl p-5 text-center hover:shadow-md transition"
            >
              <p className="text-2xl mb-2">{feature.icon}</p>
              <p className="font-semibold text-slate-900 text-sm mb-1">{feature.title}</p>
              <p className="text-xs text-slate-500">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

