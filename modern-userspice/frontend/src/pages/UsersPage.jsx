import { useState, useEffect } from 'react'
import apiService from '../services/api'

function UsersPage() {
    const [users, setUsers] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [showAddModal, setShowAddModal] = useState(false)
    const [showRoleModal, setShowRoleModal] = useState(false)
    const [selectedUser, setSelectedUser] = useState(null)
    const [roles, setRoles] = useState([])
    const [newUser, setNewUser] = useState({
        username: '',
        email: '',
        password: '',
        full_name: '',
        selectedRoleIds: []
    })
    const [showEditModal, setShowEditModal] = useState(false)
    const [editUser, setEditUser] = useState({
        id: null,
        username: '',
        email: '',
        full_name: '',
        password: ''
    })

    useEffect(() => {
        fetchUsers()
        fetchRoles()
    }, [])

    const fetchRoles = async () => {
        try {
            const data = await apiService.getRoles()
            setRoles(data)
        } catch (error) {
            console.error('Failed to fetch roles:', error)
        }
    }

    const fetchUsers = async () => {
        try {
            setLoading(true)
            const data = await apiService.getUsers()
            setUsers(data)
        } catch (error) {
            setError(error.message)
            console.error('Failed to fetch users:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleAddUser = async (e) => {
        e.preventDefault()

        // Validate password length
        if (newUser.password.length < 8) {
            alert('Password must be at least 8 characters long')
            return
        }

        try {
            // Create user
            const user = await apiService.createUser({
                username: newUser.username,
                email: newUser.email,
                password: newUser.password,
                full_name: newUser.full_name
            })

            // Assign selected roles
            if (newUser.selectedRoleIds.length > 0) {
                for (const roleId of newUser.selectedRoleIds) {
                    try {
                        await apiService.assignRole(user.id, roleId)
                    } catch (error) {
                        console.error('Failed to assign role:', error)
                    }
                }
            }

            setShowAddModal(false)
            setNewUser({ username: '', email: '', password: '', full_name: '', selectedRoleIds: [] })
            fetchUsers()
        } catch (error) {
            console.error('Failed to create user:', error)
            const errorMsg = error.message || 'Failed to create user. Please try again.'
            alert('Failed to create user: ' + errorMsg)
        }
    }

    const handleToggleRoleSelection = (roleId) => {
        setNewUser(prev => ({
            ...prev,
            selectedRoleIds: prev.selectedRoleIds.includes(roleId)
                ? prev.selectedRoleIds.filter(id => id !== roleId)
                : [...prev.selectedRoleIds, roleId]
        }))
    }

    const openEditModal = (user) => {
        setEditUser({
            id: user.id,
            username: user.username,
            email: user.email,
            full_name: user.full_name || '',
            password: ''
        })
        setShowEditModal(true)
    }

    const handleUpdateUser = async (e) => {
        e.preventDefault()

        // Validate password if provided
        if (editUser.password && editUser.password.length < 8) {
            alert('Password must be at least 8 characters long')
            return
        }

        try {
            const updateData = {
                username: editUser.username,
                email: editUser.email,
                full_name: editUser.full_name
            }

            // Only include password if it's been changed
            if (editUser.password) {
                updateData.password = editUser.password
            }

            await apiService.updateUser(editUser.id, updateData)
            setShowEditModal(false)
            setEditUser({ id: null, username: '', email: '', full_name: '', password: '' })
            fetchUsers()
        } catch (error) {
            console.error('Failed to update user:', error)
            alert('Failed to update user: ' + (error.message || 'Unknown error'))
        }
    }

    const handleAssignRole = async (roleId) => {
        try {
            await apiService.assignRole(selectedUser.id, roleId)
            setShowRoleModal(false)
            setSelectedUser(null)
            fetchUsers()
        } catch (error) {
            console.error('Failed to assign role:', error)
            alert('Failed to assign role: ' + error.message)
        }
    }

    const handleRemoveRole = async (roleId) => {
        if (!confirm('Remove this role from user?')) return
        try {
            await apiService.removeRole(selectedUser.id, roleId)
            fetchUsers()
        } catch (error) {
            console.error('Failed to remove role:', error)
            alert('Failed to remove role: ' + error.message)
        }
    }

    const openRoleModal = (user) => {
        setSelectedUser(user)
        setShowRoleModal(true)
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
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Error loading users</h3>
                    <p className="text-gray-600 mb-4">{error}</p>
                    <button
                        onClick={fetchUsers}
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
                    <h1 className="text-3xl font-bold text-gray-900">Users</h1>
                    <p className="text-gray-600 mt-2">Manage user accounts and permissions</p>
                </div>
                <button
                    className="btn-primary"
                    onClick={() => setShowAddModal(true)}
                >
                    Add New User
                </button>
            </div>

            <div className="card">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    User
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Roles
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Status
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Created
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {users.map((user) => (
                                <tr key={user.id}>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div>
                                            <div className="text-sm font-medium text-gray-900">{user.username}</div>
                                            <div className="text-sm text-gray-500">{user.email}</div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex flex-wrap gap-1">
                                            {/* System-level roles only (core roles, no plugin roles) */}
                                            {user.roles && user.roles.filter(role => !role.plugin_name).length > 0 ? (
                                                user.roles.filter(role => !role.plugin_name).map((role, index) => (
                                                    <span
                                                        key={`system-${index}`}
                                                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                                                        title={role.description || 'System role'}
                                                    >
                                                        {role.name || 'No Role'}
                                                    </span>
                                                ))
                                            ) : null}
                                            {/* Show "No Roles" only if system roles are empty */}
                                            {(!user.roles || user.roles.filter(role => !role.plugin_name).length === 0) && (
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                                    No System Roles
                                                </span>
                                            )}
                                            <button
                                                onClick={() => openRoleModal(user)}
                                                className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800 hover:bg-green-200"
                                            >
                                                + Role
                                            </button>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${user.is_active
                                            ? 'bg-green-100 text-green-800'
                                            : 'bg-red-100 text-red-800'
                                            }`}>
                                            {user.is_active ? 'Active' : 'Inactive'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {new Date(user.created_at).toLocaleDateString()}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                        <button
                                            onClick={() => openEditModal(user)}
                                            className="text-blue-600 hover:text-blue-900 mr-3"
                                        >
                                            Edit
                                        </button>
                                        <button className="text-red-600 hover:text-red-900">
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Add User Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
                    <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-medium text-gray-900">Add New User</h3>
                            <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600">
                                ×
                            </button>
                        </div>
                        <form onSubmit={handleAddUser}>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                                    <input
                                        type="text"
                                        required
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                        value={newUser.username}
                                        onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                                    <input
                                        type="email"
                                        required
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                        value={newUser.email}
                                        onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Password (min 8 characters)</label>
                                    <input
                                        type="password"
                                        required
                                        minLength={8}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                        value={newUser.password}
                                        onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                                    <input
                                        type="text"
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                        value={newUser.full_name}
                                        onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Roles</label>
                                    <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto border border-gray-300 rounded-md p-2">
                                        {roles.map((role) => (
                                            <button
                                                key={role.id}
                                                type="button"
                                                onClick={() => handleToggleRoleSelection(role.id)}
                                                className={`px-3 py-1 rounded text-sm ${newUser.selectedRoleIds.includes(role.id)
                                                        ? 'bg-blue-600 text-white'
                                                        : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                                                    }`}
                                            >
                                                {newUser.selectedRoleIds.includes(role.id) ? '✓ ' : ''}
                                                {role.name}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                            <div className="flex justify-end space-x-3 mt-6">
                                <button type="button" onClick={() => setShowAddModal(false)} className="btn-secondary">
                                    Cancel
                                </button>
                                <button type="submit" className="btn-primary">
                                    Create User
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Assign Role Modal */}
            {showRoleModal && selectedUser && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
                    <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-medium text-gray-900">Manage Roles for {selectedUser.username}</h3>
                            <button onClick={() => setShowRoleModal(false)} className="text-gray-400 hover:text-gray-600">
                                ×
                            </button>
                        </div>

                        <div className="space-y-3">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Add Role (System Roles Only)</label>
                                <div className="flex flex-wrap gap-2">
                                    {roles
                                        .filter(role => !role.plugin_name) // Only show core roles (plugin_name is null/undefined)
                                        .map((role) => {
                                        const hasRole = selectedUser.roles?.some(r => r.id === role.id)
                                        return (
                                            <button
                                                key={role.id}
                                                type="button"
                                                onClick={() => handleAssignRole(role.id)}
                                                disabled={hasRole}
                                                className={`px-3 py-1 rounded text-sm ${hasRole
                                                    ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                                                    : 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                                                    }`}
                                            >
                                                {hasRole ? '✓ ' : '+ '}
                                                {role.name}
                                            </button>
                                        )
                                    })}
                                </div>
                                {roles.filter(role => role.plugin_name).length > 0 && (
                                    <p className="mt-2 text-xs text-gray-500">
                                        Note: Plugin-specific roles (e.g., Principal Investigator, Clinical Coordinator) are managed through their respective plugin interfaces.
                                    </p>
                                )}
                            </div>

                            {/* Current Roles - System-level roles only (no plugin roles) */}
                            {selectedUser.roles && selectedUser.roles.filter(role => !role.plugin_name).length > 0 && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Current Roles (System)</label>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedUser.roles.filter(role => !role.plugin_name).map((role) => (
                                            <button
                                                key={role.id}
                                                type="button"
                                                onClick={() => handleRemoveRole(role.id)}
                                                className="px-3 py-1 rounded text-sm bg-red-100 text-red-800 hover:bg-red-200"
                                            >
                                                × {role.name}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Show message if no system roles */}
                            {(!selectedUser.roles || selectedUser.roles.filter(role => !role.plugin_name).length === 0) && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Current Roles</label>
                                    <p className="text-sm text-gray-500">No system roles assigned</p>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end mt-6">
                            <button onClick={() => setShowRoleModal(false)} className="btn-secondary">
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit User Modal */}
            {showEditModal && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
                    <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-medium text-gray-900">Edit User</h3>
                            <button onClick={() => setShowEditModal(false)} className="text-gray-400 hover:text-gray-600">
                                ×
                            </button>
                        </div>
                        <form onSubmit={handleUpdateUser}>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                                    <input
                                        type="text"
                                        required
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                        value={editUser.username}
                                        onChange={(e) => setEditUser({ ...editUser, username: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                                    <input
                                        type="email"
                                        required
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                        value={editUser.email}
                                        onChange={(e) => setEditUser({ ...editUser, email: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                                    <input
                                        type="text"
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                        value={editUser.full_name}
                                        onChange={(e) => setEditUser({ ...editUser, full_name: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">New Password (optional, min 8 characters)</label>
                                    <input
                                        type="password"
                                        minLength={8}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                        placeholder="Leave empty to keep current password"
                                        value={editUser.password}
                                        onChange={(e) => setEditUser({ ...editUser, password: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="flex justify-end space-x-3 mt-6">
                                <button type="button" onClick={() => setShowEditModal(false)} className="btn-secondary">
                                    Cancel
                                </button>
                                <button type="submit" className="btn-primary">
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

export default UsersPage
