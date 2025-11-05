import { Routes, Route } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import ProtectedRoute from './components/common/ProtectedRoute'

// Import pages
import LoginPage from '@pages/LoginPage'
import DashboardPage from '@pages/DashboardPage'
import UsersPage from '@pages/UsersPage'
import RolesPage from '@pages/RolesPage'
import SettingsPage from '@pages/SettingsPage'

// Import components
import Navbar from '@components/common/Navbar'

function AppContent() {
    const { user, loading } = useAuth()

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<LoginPage />} />
                <Route
                    path="/*"
                    element={
                        <ProtectedRoute>
                            <div className="flex flex-col min-h-screen">
                                <Navbar user={user} />
                                <main className="flex-1 p-6">
                                    <Routes>
                                        <Route path="/" element={<DashboardPage />} />
                                        <Route path="/dashboard" element={<DashboardPage />} />
                                        <Route path="/users" element={<UsersPage />} />
                                        <Route path="/roles" element={<RolesPage />} />
                                        <Route path="/settings" element={<SettingsPage />} />
                                    </Routes>
                                </main>
                            </div>
                        </ProtectedRoute>
                    }
                />
            </Routes>
        </div>
    )
}

function App() {
    return (
        <AuthProvider>
            <AppContent />
        </AuthProvider>
    )
}

export default App
