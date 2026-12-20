import { createBrowserRouter, Navigate } from 'react-router'
import { LoginPage } from '@/pages/Auth/LoginPage'
import { RegisterPage } from '@/pages/Auth/RegisterPage'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'

// Lazy-loaded pages (Tasks 5–10)
import { lazy, Suspense } from 'react'
const VehicleListPage = lazy(() => import('@/pages/Dashboard/VehicleListPage').then(m => ({ default: m.VehicleListPage })))
const VehicleDetailPage = lazy(() => import('@/pages/Dashboard/VehicleDetailPage').then(m => ({ default: m.VehicleDetailPage })))
const VehicleCreatePage = lazy(() => import('@/pages/Dashboard/VehicleCreatePage').then(m => ({ default: m.VehicleCreatePage })))
const VehicleEditPage = lazy(() => import('@/pages/Dashboard/VehicleEditPage').then(m => ({ default: m.VehicleEditPage })))
const ProfilePage = lazy(() => import('@/pages/Dashboard/ProfilePage').then(m => ({ default: m.ProfilePage })))

function Loading() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
    </div>
  )
}

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  {
    path: '/dashboard',
    element: (
      <ProtectedRoute>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/dashboard/vehicles" replace /> },
      {
        path: 'vehicles',
        element: <Suspense fallback={<Loading />}><VehicleListPage /></Suspense>,
      },
      {
        path: 'vehicles/new',
        element: <Suspense fallback={<Loading />}><VehicleCreatePage /></Suspense>,
      },
      {
        path: 'vehicles/:id',
        element: <Suspense fallback={<Loading />}><VehicleDetailPage /></Suspense>,
      },
      {
        path: 'vehicles/:id/edit',
        element: <Suspense fallback={<Loading />}><VehicleEditPage /></Suspense>,
      },
      {
        path: 'profile',
        element: <Suspense fallback={<Loading />}><ProfilePage /></Suspense>,
      },
    ],
  },
  { path: '*', element: <Navigate to="/login" replace /> },
])
