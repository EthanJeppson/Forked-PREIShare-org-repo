import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { AppShell } from '../components/dashboard/AppShell'
import { SessionBar } from '../components/dashboard/SessionBar'
import { getUser } from '../lib/auth/session'

export const Route = createFileRoute('/dashboard')({
  beforeLoad: async () => {
    const user = await getUser()
    if (!user) throw redirect({ to: '/login' })
    return { user }
  },
  component: DashboardLayout,
})

function DashboardLayout() {
  const { user } = Route.useRouteContext()

  return (
    <AppShell>
      <SessionBar user={user} />
      <Outlet />
    </AppShell>
  )
}
