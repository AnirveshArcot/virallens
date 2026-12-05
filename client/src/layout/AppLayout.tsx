import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar.tsx'

/** The frame around every logged-in page: sidebar on the left, the page on the right. */
export function AppLayout() {
  return (
    <div className="flex h-full bg-paper text-ink">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Outlet />
      </div>
    </div>
  )
}
