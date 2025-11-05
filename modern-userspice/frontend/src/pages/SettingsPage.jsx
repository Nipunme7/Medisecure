import { useState } from 'react'

function SettingsPage() {
    const [settings, setSettings] = useState({
        siteName: 'Modern UserSpice',
        siteDescription: 'A modular user management framework',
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
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
                <p className="text-gray-600">Configure your application settings</p>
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
                                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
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
                                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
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
                    <button type="submit" className="btn-primary">
                        Save Settings
                    </button>
                </div>
            </form>
        </div>
    )
}

export default SettingsPage
