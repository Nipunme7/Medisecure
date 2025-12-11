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

            // Get auth token
            const token = localStorage.getItem('access_token')
            const headers = {
                'Content-Type': 'application/json',
            }
            if (token) {
                headers['Authorization'] = `Bearer ${token}`
            }

            // Fetch users, roles, tenants, and plugins data
            const [users, roles, tenants, pluginsResponse] = await Promise.all([
                apiService.getUsers(),
                apiService.getRoles(),
                apiService.getTenants(),
                fetch('/api/v1/plugins/', { headers }).then(res => res.ok ? res.json() : []).catch(() => [])
            ])

            setStats({
                totalUsers: users.length,
                totalRoles: roles.length,
                activeTenants: Array.isArray(tenants) ? tenants.filter(tenant => tenant.is_active).length : 0,
                pluginsLoaded: Array.isArray(pluginsResponse) ? pluginsResponse.length : 0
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
            title: 'Healthcare Staff',
            value: stats.totalUsers,
            icon: (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
            ),
            gradient: 'from-teal-500 to-teal-600',
            bgGradient: 'from-teal-50 to-teal-100',
            description: 'Active users'
        },
        {
            title: 'Access Roles',
            value: stats.totalRoles,
            icon: (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
            ),
            gradient: 'from-emerald-500 to-emerald-600',
            bgGradient: 'from-emerald-50 to-emerald-100',
            description: 'Security roles'
        },
        {
            title: 'Healthcare Facilities',
            value: stats.activeTenants,
            icon: (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
            ),
            gradient: 'from-cyan-500 to-cyan-600',
            bgGradient: 'from-cyan-50 to-cyan-100',
            description: 'Active facilities'
        },
        {
            title: 'Clinical Modules',
            value: stats.pluginsLoaded,
            icon: (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
            ),
            gradient: 'from-teal-400 to-emerald-500',
            bgGradient: 'from-teal-50 to-emerald-50',
            description: 'Active modules'
        }
    ]

    return (
        <div className="max-w-7xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">Dashboard</h1>
                    <p className="text-gray-600 mt-2">Welcome to MediSecure Healthcare Platform</p>
                </div>
                <div className="hidden md:flex items-center space-x-2 text-sm text-gray-500">
                    <svg className="w-5 h-5 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                    <span>Secure • Compliant • Reliable</span>
                </div>
            </div>

            {loading && (
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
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
                            <div 
                                key={index} 
                                className={`relative overflow-hidden bg-gradient-to-br ${stat.bgGradient} rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 border border-white/50`}
                            >
                                <div className="p-6">
                                    <div className="flex items-start justify-between mb-4">
                                        <div className={`p-3 bg-gradient-to-br ${stat.gradient} rounded-xl shadow-md`}>
                                            <div className="text-white">
                                                {stat.icon}
                                            </div>
                                        </div>
                                        <div className="absolute top-4 right-4 opacity-10">
                                            <svg className="w-16 h-16 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                            </svg>
                                        </div>
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-1">
                                            {stat.title}
                                        </p>
                                        <p className="text-4xl font-bold bg-gradient-to-r from-gray-800 to-gray-900 bg-clip-text text-transparent mb-1">
                                            {stat.value}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            {stat.description}
                                        </p>
                                    </div>
                                </div>
                                {/* Decorative bottom border */}
                                <div className={`h-1 bg-gradient-to-r ${stat.gradient}`}></div>
                            </div>
                        ))}
                    </div>

                    {/* Recent Activity */}
                    <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6">
                        <div className="flex items-center space-x-3 mb-6">
                            <div className="w-10 h-10 bg-gradient-to-br from-teal-600 to-emerald-600 rounded-xl flex items-center justify-center shadow-md">
                                <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <h2 className="text-xl font-bold bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">System Activity</h2>
                        </div>
                        <div className="space-y-4">
                            <div className="flex items-center space-x-4 p-3 rounded-lg bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-100">
                                <div className="w-3 h-3 bg-emerald-500 rounded-full shadow-sm"></div>
                                <div className="flex-1">
                                    <span className="text-sm font-medium text-gray-800">Dashboard loaded successfully</span>
                                    <p className="text-xs text-gray-500">System operational</p>
                                </div>
                                <span className="text-xs text-gray-400 font-medium">Just now</span>
                            </div>
                            <div className="flex items-center space-x-4 p-3 rounded-lg bg-gradient-to-r from-teal-50 to-cyan-50 border border-teal-100">
                                <div className="w-3 h-3 bg-teal-500 rounded-full shadow-sm"></div>
                                <div className="flex-1">
                                    <span className="text-sm font-medium text-gray-800">Backend API connected</span>
                                    <p className="text-xs text-gray-500">All services active</p>
                                </div>
                                <span className="text-xs text-gray-400 font-medium">Just now</span>
                            </div>
                            <div className="flex items-center space-x-4 p-3 rounded-lg bg-gradient-to-r from-cyan-50 to-blue-50 border border-cyan-100">
                                <div className="w-3 h-3 bg-cyan-500 rounded-full shadow-sm"></div>
                                <div className="flex-1">
                                    <span className="text-sm font-medium text-gray-800">Authentication system active</span>
                                    <p className="text-xs text-gray-500">Security protocols enabled</p>
                                </div>
                                <span className="text-xs text-gray-400 font-medium">Just now</span>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    )
}

export default DashboardPage
