import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Navbar from './components/Navbar'

import Home from './pages/Home'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Dashboard from './pages/Dashboard'
import Assets from './pages/Assets'
import AddAsset from './pages/AddAsset'
import AssetDetails from './pages/AssetDetails'
import PublicAsset from './pages/PublicAsset'
import ScanQR from './pages/ScanQR'
import MyIssues from './pages/MyIssues'
import Issues from './pages/Issues'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Public QR landing page — NOT wrapped in ProtectedRoute. Anyone who
              scans the QR code (logged in or not) must be able to open this. */}
          <Route path="/asset/:asset_code" element={<PublicAsset />} />

          {/* Public in-app camera scanner — also NOT wrapped in ProtectedRoute.
              Lets a public user scan a physical QR label using the device
              camera and get redirected straight to /asset/:asset_code. */}
          <Route path="/scan" element={<ScanQR />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/assets"
            element={
              <ProtectedRoute>
                <Assets />
              </ProtectedRoute>
            }
          />
          <Route
            path="/assets/new"
            element={
              <ProtectedRoute>
                <AddAsset />
              </ProtectedRoute>
            }
          />
          <Route
            path="/assets/:id"
            element={
              <ProtectedRoute>
                <AssetDetails />
              </ProtectedRoute>
            }
          />

          {/* Technician: their own assigned issues + on-work toggle */}
          <Route
            path="/my-issues"
            element={
              <ProtectedRoute>
                <MyIssues />
              </ProtectedRoute>
            }
          />

          {/* Admin: all issues + technician availability + manual assignment */}
          <Route
            path="/issues"
            element={
              <ProtectedRoute>
                <Issues />
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
