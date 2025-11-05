import React from 'react'

function InventoryDashboard() {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Inventory Dashboard</h1>
                <p className="text-gray-600">Manage inventory and stock levels</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="card">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Total Items</h3>
                    <p className="text-3xl font-bold text-blue-600">1,247</p>
                    <p className="text-sm text-gray-500">In inventory</p>
                </div>

                <div className="card">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Low Stock</h3>
                    <p className="text-3xl font-bold text-red-600">23</p>
                    <p className="text-sm text-gray-500">Items need restocking</p>
                </div>

                <div className="card">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Categories</h3>
                    <p className="text-3xl font-bold text-green-600">15</p>
                    <p className="text-sm text-gray-500">Active categories</p>
                </div>

                <div className="card">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Value</h3>
                    <p className="text-3xl font-bold text-purple-600">$45K</p>
                    <p className="text-sm text-gray-500">Total inventory value</p>
                </div>
            </div>

            <div className="card">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h2>
                <div className="space-y-3">
                    <div className="flex items-center space-x-3">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="text-sm text-gray-600">New item added to inventory</span>
                        <span className="text-xs text-gray-400 ml-auto">1 hour ago</span>
                    </div>
                    <div className="flex items-center space-x-3">
                        <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                        <span className="text-sm text-gray-600">Stock level low for Item #1234</span>
                        <span className="text-xs text-gray-400 ml-auto">3 hours ago</span>
                    </div>
                    <div className="flex items-center space-x-3">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span className="text-sm text-gray-600">Inventory audit completed</span>
                        <span className="text-xs text-gray-400 ml-auto">1 day ago</span>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default InventoryDashboard
