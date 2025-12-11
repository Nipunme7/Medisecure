import { useState, lazy, Suspense } from 'react'
import { Link, useLocation } from 'react-router-dom'

/**
 * Auto-discover plugin sidebar components using Vite's glob import
 * Plugins can provide sidebar components at:
 * @plugins/{pluginName}/frontend/components/*Sidebar*.jsx
 * or
 * @plugins/{pluginName}/frontend/components/*Selector*.jsx
 */
const pluginSidebarModules = import.meta.glob('@plugins/*/frontend/components/*{Sidebar,Selector}*.jsx', {
    eager: false,
    import: 'default'
})

// Build sidebar component map from discovered modules
const pluginSidebarComponents = {}
for (const [path, importFn] of Object.entries(pluginSidebarModules)) {
    const match = path.match(/@plugins\/([^/]+)\/frontend\/components\/.+\.jsx$/)
    if (match) {
        const [, pluginName] = match
        pluginSidebarComponents[pluginName] = lazy(() => 
            importFn().catch(() => ({ default: () => null }))
        )
    }
}

function Sidebar({ plugins = [] }) {
    const location = useLocation()
    const [isCollapsed, setIsCollapsed] = useState(false)

    // Check if we're on a plugin route that has sidebar components
    const currentPlugin = plugins.find(plugin => {
        const pluginPath = `/${plugin.name}`;
        return location.pathname.startsWith(pluginPath) || 
               location.pathname.startsWith(`/plugins/${plugin.name}`);
    });
    
    // Check if we're on a plugin route that should hide main navigation
    // Plugins can specify this in their metadata, but for now check if we have a plugin sidebar component
    const isPluginRoute = currentPlugin && pluginSidebarComponents[currentPlugin.name]
    
    const hasPluginSidebar = currentPlugin && pluginSidebarComponents[currentPlugin.name];

    // Don't show navigation items on plugin routes with sidebar components - only show plugin content
    const isActive = (path) => location.pathname === path

    // Build plugin menu items from plugins prop (only if not on plugin route with sidebar)
    const pluginMenuItems = []
    if (!isPluginRoute) {
        plugins.forEach(plugin => {
            if (plugin.menu && plugin.menu.items) {
                plugin.menu.items.forEach(item => {
                    pluginMenuItems.push({
                        name: item.label,
                        href: item.path,
                        icon: item.icon || '📦'
                    })
                })
            } else {
                // Fallback: create menu item from plugin name
                pluginMenuItems.push({
                    name: plugin.display_name || plugin.name.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
                    href: `/${plugin.name}`,
                    icon: '📦'
                })
            }
        })
    }

    return (
        <div className={`bg-white shadow-xl border-r border-gray-200 transition-all duration-300 flex flex-col h-screen ${isCollapsed ? 'w-20' : 'w-72'
            }`}>
                {/* Logo/Brand Section */}
                <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                            {!isCollapsed ? (
                                <div className="flex items-center space-x-3">
                                    <div className="w-10 h-10 bg-gradient-to-br from-teal-600 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg">
                                        <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h1 className="text-gray-900 font-bold text-lg bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">MediSecure</h1>
                                        <p className="text-gray-500 text-xs">Healthcare Platform</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="w-10 h-10 bg-gradient-to-br from-teal-600 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg mx-auto">
                                    <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                    </svg>
                                </div>
                            )}
                <button
                    onClick={() => setIsCollapsed(!isCollapsed)}
                                className="p-2 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-all duration-200"
                >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            {isCollapsed ? (
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            ) : (
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            )}
                    </svg>
                </button>
                </div>
            </div>

                {/* Navigation Section - Only show on non-plugin routes */}
                {!isPluginRoute && (
                    <nav className="flex-1 px-4 py-6 overflow-y-auto sidebar-scroll">
                        {pluginMenuItems.length > 0 && (
                            <div>
                                {!isCollapsed && (
                                    <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider px-3 mb-3">Plugins</p>
                                )}
                                <ul className="space-y-1">
                                    {pluginMenuItems.map((item) => (
                                        <li key={item.href}>
                                            <Link
                                                to={item.href}
                                                className={`flex items-center px-3 py-3 rounded-xl transition-all duration-200 ${
                                                    isActive(item.href) 
                                                        ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-500/50' 
                                                        : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                                                } ${isCollapsed ? 'justify-center' : ''}`}
                                            >
                                                <span className="text-xl">{item.icon}</span>
                                                {!isCollapsed && (
                                                    <span className="ml-3 font-medium">{item.name}</span>
                                                )}
                                                {isActive(item.href) && !isCollapsed && (
                                                    <div className="ml-auto w-2 h-2 bg-white rounded-full"></div>
                                )}
                            </Link>
                        </li>
                    ))}
                </ul>
                            </div>
                        )}
            </nav>
                )}

            {/* On plugin routes with sidebar components, show only plugin content in main nav area */}
            {isPluginRoute && hasPluginSidebar && (
                <nav className="flex-1 px-4 py-6 overflow-y-auto sidebar-scroll">
                    <Suspense fallback={
                        <div className="flex items-center justify-center h-32">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
                    </div>
                    }>
                        {(() => {
                            const PluginSidebarComponent = pluginSidebarComponents[currentPlugin.name];
                            return <PluginSidebarComponent collapsed={isCollapsed} />;
                        })()}
                    </Suspense>
                </nav>
                                )}

                {/* Plugin-specific sidebar components for non-plugin routes (if needed) */}
                {!isPluginRoute && hasPluginSidebar && (
                    <div className="border-t border-gray-200 p-4">
                    <Suspense fallback={null}>
                        {(() => {
                            const PluginSidebarComponent = pluginSidebarComponents[currentPlugin.name];
                            return <PluginSidebarComponent collapsed={isCollapsed} />;
                        })()}
                    </Suspense>
                </div>
            )}
        </div>
    )
}

export default Sidebar
