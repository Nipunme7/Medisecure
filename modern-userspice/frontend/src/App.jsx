import { Routes, Route } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import ProtectedRoute from './components/common/ProtectedRoute'
import { usePlugins } from './hooks/usePlugins'
import { PluginLoader } from './components/plugins/PluginLoader'

// Lazy load Clinical Admin Page
const ClinicalAdminPage = lazy(() => 
    import('@plugins/clinical/frontend/components/ClinicalAdminPage.jsx')
        .catch(() => import('@plugins/clinical/frontend/components/ClinicalAdminPage'))
)

// Import pages
import LoginPage from '@pages/LoginPage'
import DashboardPage from '@pages/DashboardPage'
import UsersPage from '@pages/UsersPage'
import RolesPage from '@pages/RolesPage'
import SettingsPage from '@pages/SettingsPage'

// Import components
import Navbar from '@components/common/Navbar'
import { PluginProviderLoader } from './components/plugins/PluginProviderLoader'

function AppContent() {
    const { user, loading: authLoading } = useAuth()
    const { plugins, loading: pluginsLoading } = usePlugins()

    if (authLoading || pluginsLoading) {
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
                            <PluginProviderLoader plugins={plugins}>
                                <Routes>
                                    {/* Core routes - with layout wrapper */}
                                    <Route path="/" element={
                                        <div className="flex min-h-screen">
                                            <div className="flex-1 flex flex-col">
                                                <Navbar user={user} plugins={plugins} />
                                                <main className="flex-1 p-8 bg-gradient-to-br from-slate-50 via-white to-slate-50">
                                                    <DashboardPage />
                                                </main>
                                            </div>
                                        </div>
                                    } />
                                    <Route path="/dashboard" element={
                                        <div className="flex min-h-screen">
                                            <div className="flex-1 flex flex-col">
                                                <Navbar user={user} plugins={plugins} />
                                                <main className="flex-1 p-8 bg-gradient-to-br from-slate-50 via-white to-slate-50">
                                                    <DashboardPage />
                                                </main>
                                            </div>
                                        </div>
                                    } />
                                    <Route path="/users" element={
                                        <div className="flex min-h-screen">
                                            <div className="flex-1 flex flex-col">
                                                <Navbar user={user} plugins={plugins} />
                                                <main className="flex-1 p-8 bg-gradient-to-br from-slate-50 via-white to-slate-50">
                                                    <UsersPage />
                                                </main>
                                            </div>
                                        </div>
                                    } />
                                    <Route path="/roles" element={
                                        <div className="flex min-h-screen">
                                            <div className="flex-1 flex flex-col">
                                                <Navbar user={user} plugins={plugins} />
                                                <main className="flex-1 p-8 bg-gradient-to-br from-slate-50 via-white to-slate-50">
                                                    <RolesPage />
                                                </main>
                                            </div>
                                        </div>
                                    } />
                                    <Route path="/settings" element={
                                        <div className="flex min-h-screen">
                                            <div className="flex-1 flex flex-col">
                                                <Navbar user={user} plugins={plugins} />
                                                <main className="flex-1 p-8 bg-gradient-to-br from-slate-50 via-white to-slate-50">
                                                    <SettingsPage />
                                                </main>
                                            </div>
                                        </div>
                                    } />
                                    
                                    {/* Plugin routes - dynamically loaded (plugins provide their own layout) */}
                                    {plugins.map((plugin) => {
                                        // Create routes for each plugin
                                        if (plugin.menu && plugin.menu.items) {
                                            return plugin.menu.items.map((item, idx) => {
                                                // Extract plugin name from path
                                                const pathParts = item.path.split('/').filter(Boolean)
                                                const pluginName = pathParts[0] || plugin.name
                                                
                                                return (
                                                    <Route
                                                        key={`${plugin.name}-${idx}`}
                                                        path={item.path}
                                                        element={<PluginLoader pluginName={pluginName} />}
                                                    />
                                                )
                                            })
                                        }
                                        // Fallback: create route from plugin name
                                        return (
                                            <Route
                                                key={plugin.name}
                                                path={`/${plugin.name}`}
                                                element={<PluginLoader pluginName={plugin.name} />}
                                            />
                                        )
                                    })}
                                    
                                    {/* Clinical Admin Route - Separate admin page */}
                                    <Route
                                        path="/clinical/admin"
                                        element={
                                            <Suspense fallback={
                                                <div className="flex min-h-screen items-center justify-center">
                                                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                                                </div>
                                            }>
                                                <ClinicalAdminPage />
                                            </Suspense>
                                        }
                                    />
                                </Routes>
                            </PluginProviderLoader>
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
