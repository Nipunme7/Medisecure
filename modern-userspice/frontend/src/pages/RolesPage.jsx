import { useState, useEffect } from 'react'
import apiService from '../services/api'
import { useAuth } from '../contexts/AuthContext'

function RolesPage() {
    const { user } = useAuth()
    const [roles, setRoles] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [showAddModal, setShowAddModal] = useState(false)
    const [showEditModal, setShowEditModal] = useState(false)
    const [selectedRole, setSelectedRole] = useState(null)
    const [permissions, setPermissions] = useState([]) // All available permissions
    const [loadingPermissions, setLoadingPermissions] = useState({}) // Track which permissions are being toggled
    const [newRole, setNewRole] = useState({
        name: '',
        description: '',
        selectedPermissionIds: []
    })

    // Check if user is admin (case-insensitive role name)
    const isAdmin = (user?.roles?.some(role => role?.name?.toLowerCase() === 'admin')) || false

    useEffect(() => {
        fetchRoles()
        fetchAllPermissions()
    }, [])

    const fetchAllPermissions = async () => {
        try {
            const data = await apiService.getAllPermissions()
            setPermissions(data)
        } catch (error) {
            console.error('Failed to fetch permissions:', error)
        }
    }

    const fetchRoles = async () => {
        try {
            setLoading(true)
            setError(null)
            const data = await apiService.getRoles()
            setRoles(data)
        } catch (error) {
            setError(error.message)
            console.error('Failed to fetch roles:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleAddRole = async (e) => {
        e.preventDefault()

        if (!isAdmin) {
            alert('Only admins can create roles')
            return
        }

        try {
            await apiService.createRole({
                name: newRole.name,
                description: newRole.description
            })
            setShowAddModal(false)
            setNewRole({ name: '', description: '', selectedPermissionIds: [] })
            fetchRoles()
        } catch (error) {
            console.error('Failed to create role:', error)
            alert('Failed to create role: ' + (error.message || 'Unknown error'))
        }
    }

    const handleEditRole = async (role) => {
        if (!isAdmin) {
            alert('Only admins can edit roles')
            return
        }
        setSelectedRole(role)
        setShowEditModal(true)
    }

    const togglePermission = async (permissionId, isAssigned) => {
        if (!selectedRole) return

        // Set loading state for this specific permission
        setLoadingPermissions(prev => ({ ...prev, [permissionId]: true }))

        try {
            if (isAssigned) {
                await apiService.removePermissionFromRole(selectedRole.id, permissionId)
            } else {
                await apiService.assignPermissionToRole(selectedRole.id, permissionId)
            }

            // Update selectedRole state immediately for instant feedback
            const updatedPermissions = isAssigned
                ? selectedRole.permissions.filter(p => p.id !== permissionId)
                : [...selectedRole.permissions, permissions.find(p => p.id === permissionId)]

            setSelectedRole({ ...selectedRole, permissions: updatedPermissions })

            // Refresh roles to ensure data consistency in the background
            fetchRoles()
        } catch (error) {
            console.error('Failed to toggle permission:', error)
            alert('Failed to update permission: ' + (error.message || 'Unknown error'))
        } finally {
            // Clear loading state with a small delay for smooth transition
            setTimeout(() => {
                setLoadingPermissions(prev => ({ ...prev, [permissionId]: false }))
            }, 300)
        }
    }

    const handleDeleteRole = async (role) => {
        if (!isAdmin) {
            alert('Only admins can delete roles')
            return
        }

        if (!confirm(`Delete role "${role.name}"? This cannot be undone.`)) return

        try {
            await apiService.deleteRole(role.id)
            fetchRoles()
        } catch (error) {
            console.error('Failed to delete role:', error)
            alert('Failed to delete role: ' + (error.message || 'Unknown error'))
        }
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-center">
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Error loading roles</h3>
                    <p className="text-gray-600 mb-4">{error}</p>
                    <button
                        onClick={fetchRoles}
                        className="btn-primary"
                    >
                        Try Again
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="max-w-7xl mx-auto space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Roles</h1>
                    <p className="text-gray-600 mt-2">Manage user roles and permissions</p>
                </div>
                {isAdmin && (
                    <button
                        className="btn-primary"
                        onClick={() => setShowAddModal(true)}
                    >
                        Add New Role
                    </button>
                )}
            </div>

            {!isAdmin && (
                <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-md">
                    <p className="text-sm">You are viewing roles in read-only mode. Only admins can create, edit, or delete roles.</p>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                {/* Filter out plugin roles - only show core system roles in main Roles page */}
                {roles.filter(role => !role.plugin_name).map((role) => (
                    <div key={role.id} className="card">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900">{role.name}</h3>
                                <p className="text-sm text-gray-600">{role.description}</p>
                            </div>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                {role.user_roles?.length || 0} users
                            </span>
                        </div>

                        <div className="mb-4">
                            <h4 className="text-sm font-medium text-gray-900 mb-2">Permissions</h4>
                            <div className="flex flex-wrap gap-1">
                                {role.permissions && role.permissions.length > 0 ? (
                                    role.permissions.map((permission, index) => (
                                        <span
                                            key={index}
                                            className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800"
                                        >
                                            {permission.name || 'Unknown'}
                                        </span>
                                    ))
                                ) : (
                                    <span className="text-xs text-gray-500">No permissions assigned</span>
                                )}
                            </div>
                        </div>

                        <div className="flex space-x-2">
                            {isAdmin ? (
                                <>
                                    <button
                                        onClick={() => handleEditRole(role)}
                                        className="btn-secondary flex-1"
                                    >
                                        Edit
                                    </button>
                                    <button
                                        onClick={() => handleDeleteRole(role)}
                                        className="btn-danger flex-1"
                                        disabled={role.is_system_role}
                                    >
                                        Delete
                                    </button>
                                </>
                            ) : (
                                <div className="text-sm text-gray-500 py-2">
                                    Read-only mode
                                </div>
                            )}
                        </div>
                        {role.is_system_role && isAdmin && (
                            <p className="text-xs text-gray-500 mt-1">System roles cannot be deleted</p>
                        )}
                    </div>
                ))}
            </div>

            {/* Add Role Modal */}
            {showAddModal && isAdmin && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
                    <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-medium text-gray-900">Add New Role</h3>
                            <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600">
                                ×
                            </button>
                        </div>
                        <form onSubmit={handleAddRole}>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Role Name</label>
                                    <input
                                        type="text"
                                        required
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                        value={newRole.name}
                                        onChange={(e) => setNewRole({ ...newRole, name: e.target.value })}
                                        placeholder="e.g., editor, viewer"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                                    <textarea
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                        rows="3"
                                        value={newRole.description}
                                        onChange={(e) => setNewRole({ ...newRole, description: e.target.value })}
                                        placeholder="Describe the role's purpose"
                                    />
                                </div>
                            </div>
                            <div className="flex justify-end space-x-3 mt-6">
                                <button type="button" onClick={() => setShowAddModal(false)} className="btn-secondary">
                                    Cancel
                                </button>
                                <button type="submit" className="btn-primary">
                                    Create Role
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit Role Modal with Permission Management */}
            {showEditModal && selectedRole && isAdmin && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
                    <div className="relative top-10 mx-auto p-5 border w-[600px] shadow-lg rounded-md bg-white">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-medium text-gray-900">Edit Role: {selectedRole.name}</h3>
                            <button onClick={() => setShowEditModal(false)} className="text-gray-400 hover:text-gray-600">
                                ×
                            </button>
                        </div>

                        <div className="space-y-4 max-h-[600px] overflow-y-auto">
                            <div>
                                <h4 className="text-sm font-medium text-gray-900 mb-3">Permissions</h4>
                                <div className="space-y-2">
                                    {permissions.map((permission) => {
                                        const isAssigned = selectedRole.permissions?.some(p => p.id === permission.id)
                                        return (
                                            <div
                                                key={permission.id}
                                                className="flex items-center justify-between p-3 border border-gray-200 rounded-md hover:bg-gray-50"
                                            >
                                                <div>
                                                    <div className="font-medium text-sm text-gray-900">
                                                        {permission.name}
                                                    </div>
                                                    {permission.description && (
                                                        <div className="text-xs text-gray-500">
                                                            {permission.description}
                                                        </div>
                                                    )}
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => togglePermission(permission.id, isAssigned)}
                                                    disabled={loadingPermissions[permission.id]}
                                                    className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${isAssigned
                                                        ? 'bg-green-100 text-green-800 hover:bg-green-200'
                                                        : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                                                        } ${loadingPermissions[permission.id]
                                                            ? 'opacity-50 cursor-not-allowed'
                                                            : 'hover:scale-105'
                                                        }`}
                                                >
                                                    {loadingPermissions[permission.id] ? (
                                                        <span className="flex items-center">
                                                            <svg className="animate-spin h-4 w-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                            </svg>
                                                            Updating...
                                                        </span>
                                                    ) : (
                                                        <span>{isAssigned ? '✓ Remove' : '+ Add'}</span>
                                                    )}
                                                </button>
                                            </div>
                                        )
                                    })}
                                    {permissions.length === 0 && (
                                        <p className="text-sm text-gray-500">No permissions available</p>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end space-x-3 mt-6">
                            <button onClick={() => setShowEditModal(false)} className="btn-secondary">
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default RolesPage
