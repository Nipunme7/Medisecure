import React from 'react'

function ClinicalDashboard() {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Clinical Dashboard</h1>
                <p className="text-gray-600">Manage clinical trials and patient data</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="card">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Patients</h3>
                    <p className="text-3xl font-bold text-blue-600">156</p>
                    <p className="text-sm text-gray-500">Active patients</p>
                </div>

                <div className="card">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Trials</h3>
                    <p className="text-3xl font-bold text-green-600">12</p>
                    <p className="text-sm text-gray-500">Active trials</p>
                </div>

                <div className="card">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Compliance</h3>
                    <p className="text-3xl font-bold text-purple-600">98%</p>
                    <p className="text-sm text-gray-500">HIPAA compliance</p>
                </div>
            </div>

            <div className="card">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h2>
                <div className="space-y-3">
                    <div className="flex items-center space-x-3">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="text-sm text-gray-600">New patient enrolled in Trial A</span>
                        <span className="text-xs text-gray-400 ml-auto">2 hours ago</span>
                    </div>
                    <div className="flex items-center space-x-3">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span className="text-sm text-gray-600">Patient data updated</span>
                        <span className="text-xs text-gray-400 ml-auto">4 hours ago</span>
                    </div>
                    <div className="flex items-center space-x-3">
                        <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                        <span className="text-sm text-gray-600">Compliance check completed</span>
                        <span className="text-xs text-gray-400 ml-auto">1 day ago</span>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default ClinicalDashboard
