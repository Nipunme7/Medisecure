import { useState } from 'react'

function SettingsPage() {
    const [settings, setSettings] = useState({
        siteName: 'MediSecure',
        siteDescription: 'Secure Healthcare Management Platform',
        allowRegistration: true,
        requireEmailVerification: true,
        sessionTimeout: 30,
        maxLoginAttempts: 5
    })

    const handleSubmit = (e) => {
        e.preventDefault()
        // Save settings logic will be implemented later
        console.log('Settings saved:', settings)
    }

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target
        setSettings({
            ...settings,
            [name]: type === 'checkbox' ? checked : value
        })
    }

    return (
        <div className="max-w-7xl mx-auto space-y-6">
            <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gradient-to-br from-teal-600 to-emerald-600 rounded-xl flex items-center justify-center shadow-md">
                    <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                </div>
                <div>
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">System Settings</h1>
                    <p className="text-gray-600 mt-1">Configure MediSecure platform settings</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* General Settings */}
                <div className="card">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">General Settings</h2>
                    <div className="space-y-4">
                        <div>
                            <label htmlFor="siteName" className="block text-sm font-medium text-gray-700">
                                Site Name
                            </label>
                            <input
                                type="text"
                                id="siteName"
                                name="siteName"
                                value={settings.siteName}
                                onChange={handleChange}
                                className="input-field mt-1"
                            />
                        </div>
                        <div>
                            <label htmlFor="siteDescription" className="block text-sm font-medium text-gray-700">
                                Site Description
                            </label>
                            <textarea
                                id="siteDescription"
                                name="siteDescription"
                                rows={3}
                                value={settings.siteDescription}
                                onChange={handleChange}
                                className="input-field mt-1"
                            />
                        </div>
                    </div>
                </div>

                {/* Authentication Settings */}
                <div className="card">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Authentication Settings</h2>
                    <div className="space-y-4">
                        <div className="flex items-center">
                            <input
                                type="checkbox"
                                id="allowRegistration"
                                name="allowRegistration"
                                checked={settings.allowRegistration}
                                onChange={handleChange}
                                className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
                            />
                            <label htmlFor="allowRegistration" className="ml-2 block text-sm text-gray-900">
                                Allow user registration
                            </label>
                        </div>
                        <div className="flex items-center">
                            <input
                                type="checkbox"
                                id="requireEmailVerification"
                                name="requireEmailVerification"
                                checked={settings.requireEmailVerification}
                                onChange={handleChange}
                                className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
                            />
                            <label htmlFor="requireEmailVerification" className="ml-2 block text-sm text-gray-900">
                                Require email verification
                            </label>
                        </div>
                        <div>
                            <label htmlFor="sessionTimeout" className="block text-sm font-medium text-gray-700">
                                Session Timeout (minutes)
                            </label>
                            <input
                                type="number"
                                id="sessionTimeout"
                                name="sessionTimeout"
                                value={settings.sessionTimeout}
                                onChange={handleChange}
                                className="input-field mt-1"
                                min="1"
                                max="1440"
                            />
                        </div>
                        <div>
                            <label htmlFor="maxLoginAttempts" className="block text-sm font-medium text-gray-700">
                                Maximum Login Attempts
                            </label>
                            <input
                                type="number"
                                id="maxLoginAttempts"
                                name="maxLoginAttempts"
                                value={settings.maxLoginAttempts}
                                onChange={handleChange}
                                className="input-field mt-1"
                                min="1"
                                max="10"
                            />
                        </div>
                    </div>
                </div>

                {/* Plugin Settings */}
                <div className="card">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Plugin Settings</h2>
                    <div className="space-y-4">
                        <div className="text-sm text-gray-600">
                            <p>Plugin management will be available once the plugin system is implemented.</p>
                        </div>
                    </div>
                </div>

                <div className="flex justify-end">
                    <button type="submit" className="px-6 py-3 bg-gradient-to-r from-teal-600 to-emerald-600 text-white rounded-lg font-medium hover:from-teal-700 hover:to-emerald-700 shadow-md hover:shadow-lg transition-all duration-200">
                        Save Settings
                    </button>
                </div>
            </form>
        </div>
    )
}

export default SettingsPage
