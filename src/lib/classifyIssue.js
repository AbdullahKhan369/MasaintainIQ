// Rule-based issue classifier.
// NO AI API calls here — this is plain keyword matching, on purpose
// (see MaintainIQ_Build_Plan.md: "no AI subscription budget", rule-based
// classifier is the allowed fallback for Track B).
//
// Given a free-text complaint, returns a suggested title/category/priority
// plus a couple of short, safe, static tips. The user always reviews and can
// edit every field before it's actually saved (see PublicAsset.jsx).

const RULES = [
  {
    keywords: ['fire', 'smoke', 'burning', 'spark', 'sparking', 'shock', 'electrocut'],
    category: 'Electrical',
    priority: 'Critical',
    possibleCauses: ['Damaged wiring', 'Short circuit', 'Overloaded circuit'],
    initialChecks: [
      'Turn off power immediately if it is safe to do so',
      'Keep people away from the asset',
      'Do not touch exposed wires — wait for a technician',
    ],
  },
  {
    keywords: ['leak', 'leaking', 'water', 'dripping', 'flood'],
    category: 'Leakage',
    priority: 'High',
    possibleCauses: ['Blocked drain pipe', 'Damaged seal or gasket', 'Frozen coil (AC units)'],
    initialChecks: [
      'Turn off the unit if water is near any electrical parts',
      'Place a container underneath to catch the water',
      'Check the drainage line for an obvious blockage',
    ],
  },
  {
    keywords: ['noise', 'noisy', 'sound', 'vibration', 'rattling', 'grinding'],
    category: 'Mechanical',
    priority: 'Medium',
    possibleCauses: ['Loose internal parts', 'Worn bearing', 'Fan imbalance'],
    initialChecks: [
      'Note when the noise happens (on startup vs. continuous)',
      'Check for loose panels or covers',
      'Avoid running at full load until it has been inspected',
    ],
  },
  {
    keywords: ["not working", "not turning on", 'dead', 'no power', "won't start", 'not starting'],
    category: 'Power / Functional',
    priority: 'High',
    possibleCauses: ['Power supply failure', 'Tripped breaker or blown fuse', 'Internal component failure'],
    initialChecks: [
      'Check the power source and switch',
      'Check for a tripped breaker or blown fuse',
      'Confirm all cable connections are secure',
    ],
  },
  {
    keywords: ['slow', 'weak', 'low performance', 'not cooling', 'not heating', 'flicker', 'flickering'],
    category: 'Performance',
    priority: 'Medium',
    possibleCauses: ['Dirty filter or vents', 'Aging component', 'Loose connection'],
    initialChecks: [
      'Check filters or vents for dust/blockage',
      'Note how long the issue has been happening',
      'Check the surrounding environment (heat, dust, ventilation)',
    ],
  },
]

const DEFAULT_RESULT = {
  category: 'General',
  priority: 'Medium',
  possibleCauses: ['Not immediately clear from the description'],
  initialChecks: ['A technician will need to inspect the asset in person'],
}

export function classifyIssue(description) {
  const text = (description || '').toLowerCase()

  const matchedRule = RULES.find((rule) =>
    rule.keywords.some((keyword) => text.includes(keyword))
  )

  const result = matchedRule || DEFAULT_RESULT

  const trimmed = (description || '').trim()
  const suggestedTitle = trimmed.length > 60 ? trimmed.slice(0, 57) + '...' : trimmed || 'Issue reported'

  return {
    suggestedTitle,
    category: result.category,
    priority: result.priority,
    possibleCauses: result.possibleCauses,
    initialChecks: result.initialChecks,
  }
}
