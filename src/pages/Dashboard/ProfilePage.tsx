import { useProfile } from '@/hooks/useProfile'

export function ProfilePage() {
  const { data: profile, isLoading } = useProfile()

  if (isLoading) return <div className="p-6 animate-pulse">Loading…</div>
  if (!profile) return <div className="p-6 text-red-600">Could not load profile.</div>

  const fields = [
    { label: 'Email', value: profile.email },
    { label: 'Username', value: profile.username },
    { label: 'First Name', value: profile.first_name },
    { label: 'Last Name', value: profile.last_name },
    { label: 'Phone', value: profile.phone },
  ]

  return (
    <div className="p-6 max-w-lg">
      <h1 className="text-xl font-bold text-gray-900 mb-6">Profile</h1>
      <div className="bg-white rounded-xl border border-gray-100 p-5 space-y-3">
        {fields.filter((f) => f.value).map(({ label, value }) => (
          <div key={label} className="flex justify-between py-2 border-b border-gray-100 last:border-0">
            <span className="text-sm text-gray-500">{label}</span>
            <span className="text-sm font-medium text-gray-900">{value}</span>
          </div>
        ))}
      </div>
      <p className="text-xs text-gray-400 mt-4">
        To edit your profile information, use the Senna mobile app.
      </p>
    </div>
  )
}
