import { supabase } from './supabaseClient'

// Looks for technicians who have switched themselves "on work" (available = true).
// If more than one is available, picks one at random (simple + fair for a hackathon demo).
// Returns null if nobody is available right now — the issue then stays unassigned
// ("Reported") until an admin manually assigns it from the Issues page.
export async function findAvailableTechnician() {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name')
    .eq('role', 'technician')
    .eq('available', true)

  if (error || !data || data.length === 0) return null

  const randomIndex = Math.floor(Math.random() * data.length)
  return data[randomIndex]
}
