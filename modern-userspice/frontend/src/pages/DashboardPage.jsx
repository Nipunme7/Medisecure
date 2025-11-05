import { useState, useEffect } from 'react'
import apiService from '../services/api'

function DashboardPage() {
    const [stats, setStats] = useState({
        totalUsers: 0,
        totalRoles: 0,
        activeTenants: 0,
        pluginsLoaded: 0
    })
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    useEffect(() => {
        fetchDashboardData()
    }, [])

    const fetchDashboardData = async () => {
        try {
            setLoading(true)
            setError(null)

            // Fetch users, roles, and tenants data
            const [users, roles, tenants] = await Promise.all([
                apiService.getUsers(),
                apiService.getRoles(),
                apiService.getTenants()
            ])

            setStats({
                totalUsers: users.length,
                totalRoles: roles.length,
                activeTenants: Array.isArray(tenants) ? tenants.filter(tenant => tenant.is_active).length : 0,
                pluginsLoaded: 0 // Will be implemented when we add plugin system
            })
        } catch (error) {
            setError(error.message)
            console.error('Failed to fetch dashboard data:', error)
        } finally {
            setLoading(false)
        }
    }

    const statCards = [
        {
            title: 'Total Users',
            value: stats.totalUsers,
            icon: '👥',
            color: 'bg-blue-500'
        },
        {
            title: 'Total Roles',
            value: stats.totalRoles,
            icon: '🔐',
            color: 'bg-green-500'
        },
        {
            title: 'Active Tenants',
            value: stats.activeTenants,
            icon: '🏢',
            color: 'bg-purple-500'
        },
        {
            title: 'Plugins Loaded',
            value: stats.pluginsLoaded,
            icon: '🔌',
            color: 'bg-orange-500'
        }
    ]

    return (
        <div className="max-w-7xl mx-auto space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
                <p className="text-gray-600 mt-2">Welcome to Modern UserSpice</p>
            </div>

            {loading && (
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                </div>
            )}

            {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
                    <h3 className="font-medium">Error loading dashboard data</h3>
                    <p className="text-sm mt-1">{error}</p>
                    <button
                        onClick={fetchDashboardData}
                        className="mt-2 text-sm underline hover:no-underline"
                    >
                        Try Again
                    </button>
                </div>
            )}

            {!loading && !error && (
                <>
                    {/* Stats Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {statCards.map((stat, index) => (
                            <div key={index} className="card">
                                <div className="flex items-center">
                                    <div className={`${stat.color} p-3 rounded-lg`}>
                                        <span className="text-2xl">{stat.icon}</span>
                                    </div>
                                    <div className="ml-4">
                                        <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                                        <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Recent Activity */}
                    <div className="card">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h2>
                        <div className="space-y-3">
                            <div className="flex items-center space-x-3">
                                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                <span className="text-sm text-gray-600">Dashboard loaded successfully</span>
                                <span className="text-xs text-gray-400 ml-auto">Just now</span>
                            </div>
                            <div className="flex items-center space-x-3">
                                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                <span className="text-sm text-gray-600">Backend API connected</span>
                                <span className="text-xs text-gray-400 ml-auto">Just now</span>
                            </div>
                            <div className="flex items-center space-x-3">
                                <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                                <span className="text-sm text-gray-600">Authentication system active</span>
                                <span className="text-xs text-gray-400 ml-auto">Just now</span>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    )
}

export default DashboardPage
