import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

function Sidebar() {
    const location = useLocation()
    const [isCollapsed, setIsCollapsed] = useState(false)

    const navigation = [
        { name: 'Dashboard', href: '/dashboard', icon: '🏠' },
        { name: 'Users', href: '/users', icon: '👥' },
        { name: 'Roles', href: '/roles', icon: '🔐' },
        { name: 'Settings', href: '/settings', icon: '⚙️' },
    ]

    const isActive = (path) => location.pathname === path

    return (
        <div className={`bg-white shadow-sm border-r border-gray-200 transition-all duration-300 ${isCollapsed ? 'w-16' : 'w-64'
            }`}>
            <div className="p-4">
                <button
                    onClick={() => setIsCollapsed(!isCollapsed)}
                    className="w-full flex items-center justify-center p-2 text-gray-400 hover:text-gray-600"
                >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                </button>
            </div>

            <nav className="px-4 pb-4">
                <ul className="space-y-2">
                    {navigation.map((item) => (
                        <li key={item.name}>
                            <Link
                                to={item.href}
                                className={`sidebar-item ${isActive(item.href) ? 'active' : ''} ${isCollapsed ? 'justify-center' : ''
                                    }`}
                            >
                                <span className="text-lg">{item.icon}</span>
                                {!isCollapsed && (
                                    <span className="ml-3">{item.name}</span>
                                )}
                            </Link>
                        </li>
                    ))}
                </ul>
            </nav>

            {/* Plugin section */}
            <div className="px-4 pb-4">
                <div className="border-t border-gray-200 pt-4">
                    <div className={`text-xs font-semibold text-gray-500 uppercase tracking-wider ${isCollapsed ? 'text-center' : 'mb-2'
                        }`}>
                        {!isCollapsed && 'Plugins'}
                    </div>
                    <ul className="space-y-2">
                        <li>
                            <a
                                href="#"
                                className={`sidebar-item ${isCollapsed ? 'justify-center' : ''}`}
                            >
                                <span className="text-lg">🏥</span>
                                {!isCollapsed && (
                                    <span className="ml-3">Clinical</span>
                                )}
                            </a>
                        </li>
                        <li>
                            <a
                                href="#"
                                className={`sidebar-item ${isCollapsed ? 'justify-center' : ''}`}
                            >
                                <span className="text-lg">📦</span>
                                {!isCollapsed && (
                                    <span className="ml-3">Inventory</span>
                                )}
                            </a>
                        </li>
                    </ul>
                </div>
            </div>
        </div>
    )
}

export default Sidebar
