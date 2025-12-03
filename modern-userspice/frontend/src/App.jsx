import { Routes, Route } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import ProtectedRoute from './components/common/ProtectedRoute'
import { usePlugins } from './hooks/usePlugins'
import { PluginLoader } from './components/plugins/PluginLoader'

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

    // Debug: Log loading states (only log once when state changes, not on every render)
    useEffect(() => {
        if (!authLoading && !pluginsLoading) {
            console.log('✅ AppContent loaded:', { user: user?.username, pluginsCount: plugins.length })
        } else {
            console.log('⏳ AppContent loading:', { authLoading, pluginsLoading })
        }
    }, [authLoading, pluginsLoading, user, plugins])
    
    // Safety timeout: if stuck loading for more than 15 seconds, force render
    const [forceLoad, setForceLoad] = useState(false)
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (authLoading || pluginsLoading) {
                console.warn('⚠️ App stuck loading for 15s - forcing render')
                setForceLoad(true)
            }
        }, 15000)
        return () => clearTimeout(timeoutId)
    }, [authLoading, pluginsLoading])

    if ((authLoading || pluginsLoading) && !forceLoad) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading...</p>
                    <p className="text-sm text-gray-400 mt-2">Auth: {authLoading ? 'Loading' : 'Ready'}, Plugins: {pluginsLoading ? 'Loading' : 'Ready'}</p>
                </div>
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
                                                
                                                // Use component_name from menu item if specified, otherwise default to 'Layout'
                                                const componentName = item.component_name || 'Layout'
                                                
                                                return (
                                                    <Route
                                                        key={`${plugin.name}-${idx}`}
                                                        path={item.path}
                                                        element={<PluginLoader pluginName={pluginName} componentName={componentName} />}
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
