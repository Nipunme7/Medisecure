/**
 * Clinical Admin Page Component
 * Separate page for clinical trial administration
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../../frontend/src/contexts/AuthContext';
import apiService from '../../../../frontend/src/services/api';
import ClinicalSidebar from './ClinicalSidebar';

function ClinicalAdminPage() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [adminTab, setAdminTab] = useState('trials'); // 'trials', 'subjects', 'users', 'system-roles'
    const [trials, setTrials] = useState([]);
    const [loading, setLoading] = useState(true);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

    // Check if user has clinical_admin system role
    const userRoles = user?.roles || [];
    const isAdmin = userRoles.some(role => {
        const roleName = (role?.name || '').toLowerCase().trim();
        return roleName === 'clinical_admin' || roleName === 'clinicaladmin';
    }) || false;

    useEffect(() => {
        // Redirect if not admin
        if (!isAdmin && user) {
            console.warn('⚠️ User is not a clinical admin, redirecting...');
            navigate('/clinical');
        }
    }, [isAdmin, user, navigate]);

    useEffect(() => {
        loadTrials();
    }, []);

    const loadTrials = async () => {
        try {
            console.log('🔄 Loading trials...');
            setLoading(true);
            // Request trials (default limit is 100 which should be enough)
            const trialsData = await apiService.get('/plugins/clinical/trials');
            console.log('✅ Trials loaded:', trialsData);
            console.log('   Number of trials:', trialsData?.length || 0);
            if (trialsData && trialsData.length > 0) {
                console.log('   First trial:', trialsData[0]);
                console.log('   Last trial:', trialsData[trialsData.length - 1]);
                const trialIds = trialsData.map(t => t.id);
                const trialIdStrings = trialsData.map(t => t.trial_id);
                console.log('   All trial IDs:', trialIds);
                console.log('   All trial_ids:', trialIdStrings);
                console.log('   Full trial_ids array (expanded):', JSON.stringify(trialIdStrings));

                // Check if the recently created trial is in the list
                const recentTrialId = sessionStorage.getItem('lastCreatedTrialId');
                if (recentTrialId) {
                    console.log(`   🔍 Looking for recently created trial_id: "${recentTrialId}"`);
                    const found = trialIdStrings.includes(recentTrialId);
                    console.log(`   ${found ? '✅ FOUND' : '❌ NOT FOUND'} in the list`);
                }
            }
            setTrials(trialsData || []);
            console.log('✅ Trials state updated');
        } catch (error) {
            console.error('❌ Failed to load trials:', error);
        } finally {
            setLoading(false);
        }
    };

    if (!user) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto mb-4"></div>
                    <p className="text-black">Loading...</p>
                </div>
            </div>
        );
    }

    if (!isAdmin) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-gray-50">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-black mb-4">Access Denied</h1>
                    <p className="text-black mb-6">You don't have permission to access this page.</p>
                    <button
                        onClick={() => navigate('/clinical')}
                        className="px-4 py-2 bg-gradient-to-r from-teal-600 to-emerald-600 text-white rounded-lg hover:from-teal-700 hover:to-emerald-700"
                    >
                        Go to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen bg-gray-50">
            <ClinicalSidebar onCollapseChange={setSidebarCollapsed} />
            {/* Spacer to account for fixed sidebar width */}
            <div className={`transition-all duration-300 flex-shrink-0 ${sidebarCollapsed ? 'w-20' : 'w-72'}`}></div>
            <div className="flex-1 flex flex-col min-w-0">
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 shadow-lg">
                    <div className="px-12 py-10">
                        <div className="flex items-center justify-between gap-10">
                            <div className="flex-1">
                                <h1 className="text-3xl font-bold text-black mb-4">Clinical Trial Administration</h1>
                                <p className="text-black text-base">Manage trials, subjects, and user assignments</p>
                            </div>
                            <button
                                onClick={() => navigate('/clinical')}
                                className="inline-flex items-center px-6 py-3 bg-white/95 hover:bg-white text-gray-800 rounded-xl transition-all duration-200 shadow-md hover:shadow-lg font-semibold border-2 border-white/30 hover:border-white/50 backdrop-blur-sm flex-shrink-0"
                            >
                                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                                </svg>
                                Back to Dashboard
                            </button>
                        </div>
                    </div>
                </div>
                <main className="flex-1 p-8 bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50">
                    <div className="max-w-7xl mx-auto">
                        {/* Admin Panel Tabs */}
                        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
                            <div className="border-b border-gray-200 bg-gray-50/50">
                                <nav className="flex space-x-1 px-4">
                                    <button
                                        onClick={() => setAdminTab('trials')}
                                        className={`py-3 px-6 border-b-2 font-semibold text-sm transition-all duration-200 ${adminTab === 'trials'
                                            ? 'border-teal-600 text-teal-600 bg-white'
                                            : 'border-transparent text-gray-700 hover:text-teal-600 hover:bg-white/50'
                                            }`}
                                    >
                                        <span className="mr-2">📊</span>
                                        Trials Management
                                    </button>
                                    <button
                                        onClick={() => setAdminTab('subjects')}
                                        className={`py-3 px-6 border-b-2 font-semibold text-sm transition-all duration-200 ${adminTab === 'subjects'
                                            ? 'border-teal-600 text-teal-600 bg-white'
                                            : 'border-transparent text-gray-700 hover:text-teal-600 hover:bg-white/50'
                                            }`}
                                    >
                                        <span className="mr-2">👥</span>
                                        Subjects / Case IDs
                                    </button>
                                    <button
                                        onClick={() => setAdminTab('users')}
                                        className={`py-3 px-6 border-b-2 font-semibold text-sm transition-all duration-200 ${adminTab === 'users'
                                            ? 'border-teal-600 text-teal-600 bg-white'
                                            : 'border-transparent text-gray-700 hover:text-teal-600 hover:bg-white/50'
                                            }`}
                                    >
                                        <span className="mr-2">👤</span>
                                        Trial Assignments
                                    </button>
                                    <button
                                        onClick={() => setAdminTab('system-roles')}
                                        className={`py-3 px-6 border-b-2 font-semibold text-sm transition-all duration-200 ${adminTab === 'system-roles'
                                            ? 'border-teal-600 text-teal-600 bg-white'
                                            : 'border-transparent text-gray-700 hover:text-teal-600 hover:bg-white/50'
                                            }`}
                                    >
                                        <span className="mr-2">🔐</span>
                                        System Roles
                                    </button>
                                </nav>
                            </div>
                            <div className="p-6">

                                {/* Trials Management Tab */}
                                {adminTab === 'trials' && (
                                    <TrialsManagementTab
                                        trials={trials}
                                        loading={loading}
                                        onRefresh={loadTrials}
                                    />
                                )}

                                {/* Subjects Management Tab */}
                                {adminTab === 'subjects' && (
                                    <SubjectsManagementTab
                                        trials={trials}
                                        loading={loading}
                                        onRefresh={loadTrials}
                                    />
                                )}

                                {/* Trial Assignments Tab */}
                                {adminTab === 'users' && (
                                    <UserAssignmentsTab
                                        trials={trials}
                                        loading={loading}
                                        onRefresh={loadTrials}
                                    />
                                )}

                                {/* Plugin System Roles Tab */}
                                {adminTab === 'system-roles' && (
                                    <PluginSystemRolesTab />
                                )}
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}

// Trials Management Component
function TrialsManagementTab({ trials, loading, onRefresh }) {
    const [showModal, setShowModal] = useState(false);
    const [editingTrial, setEditingTrial] = useState(null);

    // Debug: Log when trials prop changes
    useEffect(() => {
        console.log('📊 TrialsManagementTab: trials prop updated');
        console.log('   Number of trials:', trials?.length || 0);
        console.log('   Trials:', trials);
    }, [trials]);

    // Prevent body scroll when modal is open
    React.useEffect(() => {
        if (showModal) {
            document.body.style.overflow = 'hidden';
            // Also hide any potential background content
            const rootElement = document.getElementById('root');
            if (rootElement) {
                rootElement.style.overflow = 'hidden';
            }
        } else {
            document.body.style.overflow = '';
            const rootElement = document.getElementById('root');
            if (rootElement) {
                rootElement.style.overflow = '';
            }
        }
        // Cleanup on unmount
        return () => {
            document.body.style.overflow = '';
            const rootElement = document.getElementById('root');
            if (rootElement) {
                rootElement.style.overflow = '';
            }
        };
    }, [showModal]);
    const [formData, setFormData] = useState({
        trial_id: '',
        title: '',
        description: '',
        location: '',
        status: 'planning',
        start_date: '',
        end_date: '',
        enrollment_start_date: '',
        enrollment_end_date: '',
        protocol_number: '',
        nct_number: '',
        notes: '',
        is_active: true
    });
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    const trialStatuses = [
        { value: 'planning', label: 'Planning' },
        { value: 'recruiting', label: 'Recruiting' },
        { value: 'active', label: 'Active' },
        { value: 'completed', label: 'Completed' },
        { value: 'terminated', label: 'Terminated' },
        { value: 'suspended', label: 'Suspended' }
    ];

    const handleOpenModal = (trial = null) => {
        setEditingTrial(trial);
        setError(null);
        if (trial) {
            // Editing existing trial
            setFormData({
                trial_id: trial.trial_id || '',
                title: trial.title || '',
                description: trial.description || '',
                location: trial.location || '',
                status: trial.status || 'planning',
                start_date: trial.start_date ? new Date(trial.start_date).toISOString().split('T')[0] : '',
                end_date: trial.end_date ? new Date(trial.end_date).toISOString().split('T')[0] : '',
                enrollment_start_date: trial.enrollment_start_date ? new Date(trial.enrollment_start_date).toISOString().split('T')[0] : '',
                enrollment_end_date: trial.enrollment_end_date ? new Date(trial.enrollment_end_date).toISOString().split('T')[0] : '',
                protocol_number: trial.protocol_number || '',
                nct_number: trial.nct_number || '',
                notes: trial.notes || '',
                is_active: trial.is_active !== undefined ? trial.is_active : true
            });
        } else {
            // Creating new trial
            setFormData({
                trial_id: '',
                title: '',
                description: '',
                location: '',
                status: 'planning',
                start_date: '',
                end_date: '',
                enrollment_start_date: '',
                enrollment_end_date: '',
                protocol_number: '',
                nct_number: '',
                notes: '',
                is_active: true
            });
        }
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setEditingTrial(null);
        setError(null);
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError(null);

        try {
            // Helper function to safely convert date strings to ISO format
            const formatDate = (dateStr) => {
                if (!dateStr || dateStr.trim() === '') {
                    return null;
                }
                try {
                    const date = new Date(dateStr);
                    if (isNaN(date.getTime())) {
                        console.warn(`Invalid date: ${dateStr}`);
                        return null;
                    }
                    return date.toISOString();
                } catch (e) {
                    console.warn(`Error parsing date ${dateStr}:`, e);
                    return null;
                }
            };

            const payload = {
                trial_id: formData.trial_id.trim(),
                title: formData.title.trim(),
                description: formData.description?.trim() || null,
                location: formData.location?.trim() || null,
                status: formData.status || 'planning',
                start_date: formatDate(formData.start_date),
                end_date: formatDate(formData.end_date),
                enrollment_start_date: formatDate(formData.enrollment_start_date),
                enrollment_end_date: formatDate(formData.enrollment_end_date),
                protocol_number: formData.protocol_number?.trim() || null,
                nct_number: formData.nct_number?.trim() || null,
                notes: formData.notes?.trim() || null,
                is_active: formData.is_active !== undefined ? formData.is_active : true
            };

            console.log('Submitting trial:', { editingTrial, payload });
            let result;
            if (editingTrial) {
                // Update existing trial
                console.log(`Updating trial ${editingTrial.id} at /plugins/clinical/trials/${editingTrial.id}`);
                result = await apiService.put(`/plugins/clinical/trials/${editingTrial.id}`, payload);
            } else {
                // Create new trial
                console.log('Creating new trial at /plugins/clinical/trials');
                result = await apiService.post('/plugins/clinical/trials', payload);
            }
            console.log('Trial saved successfully:', result);
            console.log('   Created trial ID:', result.id);
            console.log('   Created trial_id:', result.trial_id);

            // Store the created trial_id to check if it appears in the refresh
            if (result.trial_id) {
                sessionStorage.setItem('lastCreatedTrialId', result.trial_id);
                console.log(`   💾 Stored trial_id "${result.trial_id}" to sessionStorage for verification`);
            }

            console.log('🔄 Closing modal and refreshing trials...');

            handleCloseModal();

            // Wait a bit for modal to close, then refresh
            setTimeout(async () => {
                console.log('🔄 Calling onRefresh...');
                await onRefresh();
                console.log('✅ Refresh completed');
            }, 200);
        } catch (err) {
            console.error('Failed to save trial:', err);
            console.error('Error details:', {
                message: err.message,
                response: err.response,
                stack: err.stack
            });
            // Handle different error formats
            let errorMessage = 'Failed to save trial. Please try again.';
            if (err.message) {
                errorMessage = err.message;
            } else if (err.response?.data?.detail) {
                errorMessage = err.response.data.detail;
            } else if (typeof err === 'string') {
                errorMessage = err;
            }
            setError(errorMessage);
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (trial) => {
        if (!window.confirm(`Are you sure you want to delete trial "${trial.trial_id} - ${trial.title}"? This action cannot be undone.`)) {
            return;
        }

        try {
            console.log(`Deleting trial ${trial.id} at /plugins/clinical/trials/${trial.id}`);
            await apiService.delete(`/plugins/clinical/trials/${trial.id}`);
            console.log('Trial deleted successfully');
            onRefresh(); // Reload trials list
        } catch (err) {
            console.error('Failed to delete trial:', err);
            console.error('Error details:', {
                message: err.message,
                response: err.response,
                stack: err.stack
            });
            // Handle different error formats
            let errorMessage = 'Failed to delete trial. Please try again.';
            if (err.message) {
                errorMessage = err.message;
            } else if (err.response?.data?.detail) {
                errorMessage = err.response.data.detail;
            } else if (typeof err === 'string') {
                errorMessage = err;
            }
            alert(errorMessage);
        }
    };

    return (
        <div>
            <div className="flex items-center justify-start gap-6 mb-8">
                <div className="flex-1">
                    <h3 className="text-2xl font-bold text-black mb-1">Manage Clinical Trials</h3>
                    <p className="text-sm text-black">Create, edit, and manage clinical trial information</p>
                </div>
                <button
                    onClick={() => handleOpenModal(null)}
                    className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-teal-600 to-emerald-600 text-white rounded-xl hover:from-teal-700 hover:to-emerald-700 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold transform hover:-translate-y-0.5"
                >
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                    </svg>
                    Add New Trial
                </button>
            </div>
            {loading ? (
                <div className="text-center py-16">
                    <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-teal-200 border-t-teal-600"></div>
                    <p className="text-black mt-4 font-medium">Loading trials...</p>
                </div>
            ) : trials.length > 0 ? (
                <div className="overflow-hidden rounded-xl border border-gray-200 shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                                <tr>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-black uppercase tracking-wider">Trial ID</th>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-black uppercase tracking-wider">Title</th>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-black uppercase tracking-wider">Location</th>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-black uppercase tracking-wider">Status</th>
                                    <th className="px-6 py-4 text-right text-xs font-bold text-black uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-100">
                                {trials.map((trial, index) => (
                                    <tr
                                        key={trial.id}
                                        className="hover:bg-teal-50/50 transition-colors duration-150"
                                    >
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="text-sm font-bold text-black">{trial.trial_id}</span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="text-sm font-semibold text-black">{trial.title}</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center text-sm text-black">
                                                <svg className="w-4 h-4 mr-2 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                                </svg>
                                                {trial.location}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <select
                                                value={trial.status || 'planning'}
                                                onChange={async (e) => {
                                                    try {
                                                        await apiService.put(`/plugins/clinical/trials/${trial.id}`, {
                                                            status: e.target.value
                                                        });
                                                        onRefresh();
                                                    } catch (err) {
                                                        console.error('Failed to update status:', err);
                                                        alert(err.response?.data?.detail || 'Failed to update status');
                                                    }
                                                }}
                                                className={`px-3 py-1 text-xs leading-5 font-bold rounded-lg border-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all hover:shadow-md ${trial.status === 'active' ? 'bg-green-100 text-green-800 border-green-300 hover:bg-green-200' :
                                                    trial.status === 'completed' ? 'bg-gray-100 text-gray-800 border-gray-300 hover:bg-gray-200' :
                                                        trial.status === 'recruiting' ? 'bg-purple-100 text-purple-800 border-purple-300 hover:bg-purple-200' :
                                                            trial.status === 'terminated' ? 'bg-red-100 text-red-800 border-red-300 hover:bg-red-200' :
                                                                trial.status === 'suspended' ? 'bg-yellow-100 text-yellow-800 border-yellow-300 hover:bg-yellow-200' :
                                                                    'bg-orange-100 text-orange-800 border-orange-300 hover:bg-orange-200'
                                                    }`}
                                            >
                                                {trialStatuses.map(status => (
                                                    <option key={status.value} value={status.value}>
                                                        {status.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            <div className="flex items-center justify-end space-x-3">
                                                <button
                                                    onClick={() => handleOpenModal(trial)}
                                                    className="inline-flex items-center px-3 py-1.5 text-teal-600 hover:text-teal-800 hover:bg-teal-50 rounded-lg transition-all duration-150 font-medium"
                                                >
                                                    <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                    </svg>
                                                    Edit
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(trial)}
                                                    className="inline-flex items-center px-3 py-1.5 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-all duration-150 font-medium"
                                                >
                                                    <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                <div className="text-center py-16 bg-gray-50 rounded-xl border-2 border-dashed border-gray-300">
                    <svg className="mx-auto h-12 w-12 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <h3 className="mt-4 text-lg font-semibold text-black">No trials found</h3>
                    <p className="mt-2 text-sm text-black mb-6">Get started by creating a new clinical trial.</p>
                    <button
                        onClick={() => handleOpenModal(null)}
                        className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-teal-600 to-emerald-600 text-white rounded-lg hover:from-teal-700 hover:to-emerald-700 transition-colors font-medium"
                    >
                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Add New Trial
                    </button>
                </div>
            )}

            {/* Trial Modal */}
            {showModal && (
                <div
                    className="fixed inset-0 bg-black flex items-center justify-center z-[99999] p-2 sm:p-4 overflow-y-auto"
                    onClick={handleCloseModal}
                    style={{
                        zIndex: 99999,
                        backgroundColor: 'rgba(0, 0, 0, 0.9)',
                        backdropFilter: 'blur(8px)',
                        WebkitBackdropFilter: 'blur(8px)',
                        alignItems: 'flex-start',
                        paddingTop: '2rem',
                        paddingBottom: '2rem'
                    }}
                >
                    <div
                        className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full my-auto overflow-hidden flex flex-col relative"
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            zIndex: 100000,
                            backgroundColor: '#ffffff',
                            maxHeight: 'calc(100vh - 4rem)',
                            marginTop: 'auto',
                            marginBottom: 'auto'
                        }}
                    >
                        {/* Header */}
                        <div className="sticky top-0 bg-gradient-to-r from-gray-50 via-white to-gray-50 px-4 sm:px-6 lg:px-8 py-4 sm:py-5 lg:py-6 flex items-center justify-between rounded-t-2xl shadow-lg z-10 flex-shrink-0 border-b-2 border-gray-200">
                            <div className="flex items-center space-x-3">
                                <div className="p-2 bg-blue-100 rounded-lg">
                                    <svg className="w-6 h-6 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                </div>
                                <div>
                                    <h2 className="text-2xl font-bold text-black">
                                        {editingTrial ? 'Edit Clinical Trial' : 'Create New Clinical Trial'}
                                    </h2>
                                    <p className="text-sm text-black mt-0.5">
                                        {editingTrial ? 'Update trial information' : 'Fill in the details below to create a new trial'}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={handleCloseModal}
                                className="p-2 text-black hover:bg-gray-100 rounded-lg transition-colors"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Form Content */}
                        <div className="flex-1 overflow-y-auto bg-white" style={{ maxHeight: 'calc(100vh - 12rem)' }}>
                            <form onSubmit={handleSubmit} className="p-4 sm:p-6 lg:p-8 space-y-6 lg:space-y-8 bg-white">
                                {error && (
                                    <div className="bg-red-50 border-l-4 border-red-500 text-red-800 px-4 py-4 rounded-lg shadow-sm flex items-start space-x-3 animate-shake">
                                        <svg className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <div>
                                            <p className="font-semibold">Error</p>
                                            <p className="text-sm mt-1">{error}</p>
                                        </div>
                                    </div>
                                )}

                                {/* Basic Information Section */}
                                <div className="space-y-6">
                                    <div className="flex items-center space-x-2 pb-2 border-b border-gray-200">
                                        <svg className="w-5 h-5 text-teal-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ width: '20px', height: '20px', minWidth: '20px', minHeight: '20px', maxWidth: '20px', maxHeight: '20px' }}>
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <h3 className="text-lg font-bold text-gray-900">Basic Information</h3>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {/* Trial ID */}
                                        <div className="space-y-2">
                                            <label className="flex items-center text-sm font-semibold text-gray-700">
                                                <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
                                                </svg>
                                                Trial ID <span className="text-red-500 ml-1">*</span>
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type="text"
                                                    name="trial_id"
                                                    value={formData.trial_id}
                                                    onChange={handleInputChange}
                                                    required
                                                    disabled={!!editingTrial}
                                                    className={`w-full px-4 py-3 pl-11 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium transition-all shadow-sm hover:shadow-md ${editingTrial ? 'bg-gray-50 cursor-not-allowed opacity-75' : 'hover:border-gray-400'}`}
                                                    placeholder="e.g., TRIAL-001"
                                                />
                                                <svg className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${editingTrial ? 'text-gray-400' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
                                                </svg>
                                            </div>
                                            {editingTrial && (
                                                <p className="text-xs text-gray-500 flex items-center mt-1">
                                                    <svg className="w-3 h-3 mr-1 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ width: '12px', height: '12px', minWidth: '12px', minHeight: '12px', maxWidth: '12px', maxHeight: '12px' }}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                    </svg>
                                                    <span>Trial ID cannot be changed</span>
                                                </p>
                                            )}
                                        </div>

                                        {/* Title */}
                                        <div className="space-y-2">
                                            <label className="flex items-center text-sm font-semibold text-gray-700">
                                                <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                </svg>
                                                Title <span className="text-red-500 ml-1">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                name="title"
                                                value={formData.title}
                                                onChange={handleInputChange}
                                                required
                                                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium transition-all shadow-sm hover:shadow-md hover:border-gray-400"
                                                placeholder="Enter trial title"
                                            />
                                        </div>

                                        {/* Status */}
                                        <div className="space-y-2">
                                            <label className="flex items-center text-sm font-semibold text-gray-700">
                                                <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                Status <span className="text-red-500 ml-1">*</span>
                                            </label>
                                            <div className="relative">
                                                <select
                                                    name="status"
                                                    value={formData.status}
                                                    onChange={handleInputChange}
                                                    required
                                                    className="w-full px-4 py-3 pl-11 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium appearance-none cursor-pointer transition-all shadow-sm hover:shadow-md hover:border-gray-400"
                                                >
                                                    {trialStatuses.map(status => (
                                                        <option key={status.value} value={status.value}>
                                                            {status.label}
                                                        </option>
                                                    ))}
                                                </select>
                                                <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                <svg className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                </svg>
                                            </div>
                                        </div>

                                        {/* Location */}
                                        <div className="space-y-2">
                                            <label className="flex items-center text-sm font-semibold text-gray-700">
                                                <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                                </svg>
                                                Location
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type="text"
                                                    name="location"
                                                    value={formData.location}
                                                    onChange={handleInputChange}
                                                    className="w-full px-4 py-3 pl-11 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium transition-all shadow-sm hover:shadow-md hover:border-gray-400"
                                                    placeholder="e.g., New York, NY"
                                                />
                                                <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                                </svg>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Dates Section */}
                                <div className="space-y-6">
                                    <div className="flex items-center space-x-2 pb-2 border-b border-gray-200">
                                        <svg className="w-5 h-5 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                        </svg>
                                        <h3 className="text-lg font-bold text-gray-900">Trial Dates</h3>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                                        {/* Start Date */}
                                        <div className="space-y-2">
                                            <label className="flex items-center text-sm font-semibold text-gray-700">
                                                <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                </svg>
                                                Start Date
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type="date"
                                                    name="start_date"
                                                    value={formData.start_date}
                                                    onChange={handleInputChange}
                                                    className="w-full px-4 py-3 pl-11 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium transition-all shadow-sm hover:shadow-md hover:border-gray-400"
                                                />
                                                <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                </svg>
                                            </div>
                                        </div>

                                        {/* End Date */}
                                        <div className="space-y-2">
                                            <label className="flex items-center text-sm font-semibold text-gray-700">
                                                <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                </svg>
                                                End Date
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type="date"
                                                    name="end_date"
                                                    value={formData.end_date}
                                                    onChange={handleInputChange}
                                                    className="w-full px-4 py-3 pl-11 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium transition-all shadow-sm hover:shadow-md hover:border-gray-400"
                                                />
                                                <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                </svg>
                                            </div>
                                        </div>

                                        {/* Enrollment Start Date */}
                                        <div className="space-y-2">
                                            <label className="flex items-center text-sm font-semibold text-gray-700">
                                                <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                Enrollment Start Date
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type="date"
                                                    name="enrollment_start_date"
                                                    value={formData.enrollment_start_date}
                                                    onChange={handleInputChange}
                                                    className="w-full px-4 py-3 pl-11 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium transition-all shadow-sm hover:shadow-md hover:border-gray-400"
                                                />
                                                <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                            </div>
                                        </div>

                                        {/* Enrollment End Date */}
                                        <div className="space-y-2">
                                            <label className="flex items-center text-sm font-semibold text-gray-700">
                                                <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                Enrollment End Date
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type="date"
                                                    name="enrollment_end_date"
                                                    value={formData.enrollment_end_date}
                                                    onChange={handleInputChange}
                                                    className="w-full px-4 py-3 pl-11 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium transition-all shadow-sm hover:shadow-md hover:border-gray-400"
                                                />
                                                <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Additional Information Section */}
                                <div className="space-y-6">
                                    <div className="flex items-center space-x-2 pb-2 border-b border-gray-200">
                                        <svg className="w-5 h-5 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                        </svg>
                                        <h3 className="text-lg font-bold text-gray-900">Additional Information</h3>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                                        {/* Protocol Number */}
                                        <div className="space-y-2">
                                            <label className="flex items-center text-sm font-semibold text-gray-700">
                                                <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                </svg>
                                                Protocol Number
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type="text"
                                                    name="protocol_number"
                                                    value={formData.protocol_number}
                                                    onChange={handleInputChange}
                                                    className="w-full px-4 py-3 pl-11 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium transition-all shadow-sm hover:shadow-md hover:border-gray-400"
                                                    placeholder="e.g., PROTO-2024-001"
                                                />
                                                <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                </svg>
                                            </div>
                                        </div>

                                        {/* NCT Number */}
                                        <div className="space-y-2">
                                            <label className="flex items-center text-sm font-semibold text-gray-700">
                                                <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                                                </svg>
                                                NCT Number
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type="text"
                                                    name="nct_number"
                                                    value={formData.nct_number}
                                                    onChange={handleInputChange}
                                                    className="w-full px-4 py-3 pl-11 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium transition-all shadow-sm hover:shadow-md hover:border-gray-400"
                                                    placeholder="e.g., NCT12345678"
                                                />
                                                <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                                                </svg>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Description */}
                                    <div className="space-y-2">
                                        <label className="flex items-center text-sm font-semibold text-gray-700">
                                            <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
                                            </svg>
                                            Description
                                        </label>
                                        <textarea
                                            name="description"
                                            value={formData.description}
                                            onChange={handleInputChange}
                                            rows={4}
                                            className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium transition-all shadow-sm hover:shadow-md hover:border-gray-400 resize-none"
                                            placeholder="Enter a detailed description of the clinical trial..."
                                        />
                                    </div>

                                    {/* Notes */}
                                    <div className="space-y-2">
                                        <label className="flex items-center text-sm font-semibold text-gray-700">
                                            <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                            </svg>
                                            Notes
                                        </label>
                                        <textarea
                                            name="notes"
                                            value={formData.notes}
                                            onChange={handleInputChange}
                                            rows={3}
                                            className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium transition-all shadow-sm hover:shadow-md hover:border-gray-400 resize-none"
                                            placeholder="Enter any additional notes or remarks..."
                                        />
                                    </div>

                                    {/* Active Status */}
                                    <div className="flex items-center p-4 bg-gray-50 rounded-xl border-2 border-gray-200">
                                        <input
                                            type="checkbox"
                                            name="is_active"
                                            id="is_active"
                                            checked={formData.is_active}
                                            onChange={handleInputChange}
                                            className="w-5 h-5 text-teal-600 border-gray-300 rounded focus:ring-teal-500 focus:ring-2 cursor-pointer"
                                        />
                                        <label htmlFor="is_active" className="ml-3 flex items-center text-sm font-semibold text-gray-700 cursor-pointer">
                                            <svg className="w-4 h-4 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            Active Trial
                                            <span className="ml-2 text-xs text-gray-500">(Trial is currently active and visible)</span>
                                        </label>
                                    </div>
                                </div>

                                {/* Form Actions */}
                                <div className="sticky bottom-0 bg-white border-t-2 border-gray-200 -mx-4 sm:-mx-6 lg:-mx-8 -mb-4 sm:-mb-6 lg:-mb-8 px-4 sm:px-6 lg:px-8 py-4 sm:py-5 lg:py-6 rounded-b-2xl shadow-lg flex-shrink-0">
                                    <div className="flex items-center justify-end space-x-4">
                                        <button
                                            type="button"
                                            onClick={handleCloseModal}
                                            className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 font-semibold shadow-sm hover:shadow-md"
                                            disabled={submitting}
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={submitting}
                                            className="px-8 py-3 bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 text-black rounded-xl hover:from-blue-500 hover:via-indigo-500 hover:to-purple-500 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 border-2 border-blue-300"
                                        >
                                            {submitting ? (
                                                <>
                                                    <svg className="animate-spin h-5 w-5 text-black" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                    </svg>
                                                    <span>Saving...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={editingTrial ? "M5 13l4 4L19 7" : "M12 4v16m8-8H4"} />
                                                    </svg>
                                                    <span>{editingTrial ? 'Update Trial' : 'Create Trial'}</span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// Subjects Management Component
function SubjectsManagementTab({ trials, loading, onRefresh }) {
    const [selectedTrialId, setSelectedTrialId] = useState(null);
    const [subjects, setSubjects] = useState([]);
    const [loadingSubjects, setLoadingSubjects] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [editingSubject, setEditingSubject] = useState(null);
    const [formData, setFormData] = useState({
        case_id: '',
        subject_id: '',
        enrollment_date: '',
        status: 'screening',
        age_at_enrollment: '',
        gender: '',
        notes: '',
        is_active: true
    });
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    const subjectStatuses = [
        { value: 'screening', label: 'Screening' },
        { value: 'enrolled', label: 'Enrolled' },
        { value: 'active', label: 'Active' },
        { value: 'completed', label: 'Completed' },
        { value: 'withdrawn', label: 'Withdrawn' },
        { value: 'lost_to_followup', label: 'Lost to Follow-up' }
    ];

    const genders = ['Male', 'Female', 'Other', 'Prefer not to say'];

    // Prevent body scroll when modal is open
    React.useEffect(() => {
        if (showModal) {
            document.body.style.overflow = 'hidden';
            const rootElement = document.getElementById('root');
            if (rootElement) {
                rootElement.style.overflow = 'hidden';
            }
        } else {
            document.body.style.overflow = '';
            const rootElement = document.getElementById('root');
            if (rootElement) {
                rootElement.style.overflow = '';
            }
        }
        return () => {
            document.body.style.overflow = '';
            const rootElement = document.getElementById('root');
            if (rootElement) {
                rootElement.style.overflow = '';
            }
        };
    }, [showModal]);

    useEffect(() => {
        if (selectedTrialId) {
            loadSubjects(selectedTrialId);
        }
    }, [selectedTrialId]);

    const loadSubjects = async (trialId) => {
        try {
            setLoadingSubjects(true);
            const response = await apiService.get(`/plugins/clinical/trials/${trialId}/subjects`);
            setSubjects(response.subjects || []);
        } catch (error) {
            console.error('Failed to load subjects:', error);
            setSubjects([]);
        } finally {
            setLoadingSubjects(false);
        }
    };

    const handleOpenModal = (subject = null) => {
        if (!selectedTrialId) {
            alert('Please select a trial first');
            return;
        }
        setEditingSubject(subject);
        setError(null);
        if (subject) {
            setFormData({
                case_id: subject.case_id || '',
                subject_id: subject.subject_id || '',
                enrollment_date: subject.enrollment_date ? new Date(subject.enrollment_date).toISOString().split('T')[0] : '',
                status: subject.status || 'screening',
                age_at_enrollment: subject.age_at_enrollment || '',
                gender: subject.gender || '',
                notes: subject.notes || '',
                is_active: subject.is_active !== undefined ? subject.is_active : true
            });
        } else {
            setFormData({
                case_id: '',
                subject_id: '',
                enrollment_date: '',
                status: 'screening',
                age_at_enrollment: '',
                gender: '',
                notes: '',
                is_active: true
            });
        }
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setEditingSubject(null);
        setError(null);
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError(null);

        try {
            const payload = {
                trial_id: selectedTrialId,
                ...formData,
                enrollment_date: formData.enrollment_date ? new Date(formData.enrollment_date).toISOString() : null,
                age_at_enrollment: formData.age_at_enrollment ? parseInt(formData.age_at_enrollment) : null
            };

            if (editingSubject) {
                await apiService.put(`/plugins/clinical/trials/${selectedTrialId}/subjects/${editingSubject.id}`, payload);
            } else {
                await apiService.post(`/plugins/clinical/trials/${selectedTrialId}/subjects`, payload);
            }

            handleCloseModal();
            loadSubjects(selectedTrialId);
        } catch (err) {
            console.error('Failed to save subject:', err);
            setError(err.response?.data?.detail || err.message || 'Failed to save subject. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (subject) => {
        if (!window.confirm(`Are you sure you want to delete case ID "${subject.case_id}"? This action cannot be undone.`)) {
            return;
        }

        try {
            await apiService.delete(`/plugins/clinical/trials/${selectedTrialId}/subjects/${subject.id}`);
            loadSubjects(selectedTrialId);
        } catch (err) {
            console.error('Failed to delete subject:', err);
            alert(err.response?.data?.detail || err.message || 'Failed to delete subject. Please try again.');
        }
    };

    const selectedTrial = trials.find(t => t.id === selectedTrialId);

    return (
        <div>
            <div className="flex items-center justify-start gap-6 mb-8">
                <div className="flex-1">
                    <h3 className="text-2xl font-bold text-black mb-1">Manage Subjects / Case IDs</h3>
                    <p className="text-sm text-black">Add and manage subjects for clinical trials</p>
                </div>
                <button
                    onClick={() => handleOpenModal(null)}
                    disabled={!selectedTrialId}
                    className={`inline-flex items-center px-6 py-3 rounded-xl transition-all duration-200 font-semibold ${selectedTrialId
                        ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-black hover:from-blue-700 hover:via-indigo-700 hover:to-purple-700 shadow-lg hover:shadow-xl border-2 border-transparent hover:border-blue-400/30 transform hover:-translate-y-0.5'
                        : 'bg-gray-200 text-black cursor-not-allowed'
                        }`}
                >
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                    </svg>
                    Add Case ID
                </button>
            </div>

            {/* Trial Selector */}
            <div className="mb-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-100">
                <label className="block text-sm font-bold text-black mb-3">Select Trial</label>
                <select
                    value={selectedTrialId || ''}
                    onChange={(e) => setSelectedTrialId(e.target.value ? parseInt(e.target.value) : null)}
                    className="block w-full max-w-md px-4 py-3 border-2 border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium"
                >
                    <option value="">-- Select a trial --</option>
                    {trials.map((trial) => (
                        <option key={trial.id} value={trial.id}>
                            {trial.trial_id} - {trial.title}
                        </option>
                    ))}
                </select>
                {selectedTrial && (
                    <div className="mt-4 flex items-center space-x-4 text-sm">
                        <span className="px-3 py-1 bg-teal-100 text-teal-800 rounded-full font-semibold">
                            {selectedTrial.trial_id}
                        </span>
                        <span className="text-black font-medium">{selectedTrial.location}</span>
                    </div>
                )}
            </div>

            {!selectedTrialId ? (
                <div className="text-center py-16 bg-gray-50 rounded-xl border-2 border-dashed border-gray-300">
                    <svg className="mx-auto h-12 w-12 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    <h3 className="mt-4 text-lg font-semibold text-black">Select a trial</h3>
                    <p className="mt-2 text-sm text-black">Please select a trial from above to manage subjects</p>
                </div>
            ) : loadingSubjects ? (
                <div className="text-center py-16">
                    <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-teal-200 border-t-teal-600"></div>
                    <p className="text-black mt-4 font-medium">Loading subjects...</p>
                </div>
            ) : subjects.length > 0 ? (
                <div className="overflow-hidden rounded-xl border border-gray-200 shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                                <tr>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-black uppercase tracking-wider">Case ID</th>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-black uppercase tracking-wider">Subject ID</th>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-black uppercase tracking-wider">Status</th>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-black uppercase tracking-wider">Enrollment Date</th>
                                    <th className="px-6 py-4 text-right text-xs font-bold text-black uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-100">
                                {subjects.map((subject) => (
                                    <tr key={subject.id} className="hover:bg-blue-50/50 transition-colors duration-150">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="text-sm font-bold text-black">{subject.case_id}</span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-black font-medium">
                                            {subject.subject_id || <span className="text-black">N/A</span>}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <select
                                                value={subject.status || 'screening'}
                                                onChange={async (e) => {
                                                    try {
                                                        await apiService.put(`/plugins/clinical/trials/${selectedTrialId}/subjects/${subject.id}`, {
                                                            status: e.target.value
                                                        });
                                                        loadSubjects(selectedTrialId);
                                                    } catch (err) {
                                                        console.error('Failed to update status:', err);
                                                        alert(err.response?.data?.detail || 'Failed to update status');
                                                    }
                                                }}
                                                className={`px-3 py-1 text-xs leading-5 font-bold rounded-lg border-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all hover:shadow-md capitalize ${subject.status === 'active' ? 'bg-green-100 text-green-800 border-green-300 hover:bg-green-200' :
                                                    subject.status === 'completed' ? 'bg-gray-100 text-gray-800 border-gray-300 hover:bg-gray-200' :
                                                        subject.status === 'enrolled' ? 'bg-teal-100 text-teal-800 border-teal-300 hover:bg-teal-200' :
                                                            subject.status === 'withdrawn' ? 'bg-red-100 text-red-800 border-red-300 hover:bg-red-200' :
                                                                subject.status === 'lost_to_followup' ? 'bg-yellow-100 text-yellow-800 border-yellow-300 hover:bg-yellow-200' :
                                                                    'bg-orange-100 text-orange-800 border-orange-300 hover:bg-orange-200'
                                                    }`}
                                            >
                                                {subjectStatuses.map(status => (
                                                    <option key={status.value} value={status.value}>
                                                        {status.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-black">
                                            {subject.enrollment_date ? new Date(subject.enrollment_date).toLocaleDateString() : <span className="text-black">N/A</span>}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            <div className="flex items-center justify-end space-x-3">
                                                <button
                                                    onClick={() => handleOpenModal(subject)}
                                                    className="inline-flex items-center px-3 py-1.5 text-teal-600 hover:text-teal-800 hover:bg-teal-50 rounded-lg transition-all duration-150 font-medium"
                                                >
                                                    <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                    </svg>
                                                    Edit
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(subject)}
                                                    className="inline-flex items-center px-3 py-1.5 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-all duration-150 font-medium"
                                                >
                                                    <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                <div className="text-center py-16 bg-gray-50 rounded-xl border-2 border-dashed border-gray-300">
                    <svg className="mx-auto h-12 w-12 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    <h3 className="mt-4 text-lg font-semibold text-black">No subjects found</h3>
                    <p className="mt-2 text-sm text-black mb-6">Get started by adding a new case ID for this trial.</p>
                    <button
                        onClick={() => handleOpenModal(null)}
                        className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-teal-600 to-emerald-600 text-white rounded-lg hover:from-teal-700 hover:to-emerald-700 transition-colors font-medium"
                    >
                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Add Case ID
                    </button>
                </div>
            )}

            {/* Subject Modal */}
            {showModal && (
                <div
                    className="fixed inset-0 bg-black flex items-center justify-center z-[99999] p-2 sm:p-4 overflow-y-auto"
                    onClick={handleCloseModal}
                    style={{
                        zIndex: 99999,
                        backgroundColor: 'rgba(0, 0, 0, 0.9)',
                        backdropFilter: 'blur(8px)',
                        WebkitBackdropFilter: 'blur(8px)',
                        alignItems: 'flex-start',
                        paddingTop: '2rem',
                        paddingBottom: '2rem'
                    }}
                >
                    <div
                        className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full my-auto overflow-hidden flex flex-col relative"
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            zIndex: 100000,
                            backgroundColor: '#ffffff',
                            maxHeight: 'calc(100vh - 4rem)',
                            marginTop: 'auto',
                            marginBottom: 'auto'
                        }}
                    >
                        {/* Header */}
                        <div className="sticky top-0 bg-gradient-to-r from-gray-50 via-white to-gray-50 px-4 sm:px-6 lg:px-8 py-4 sm:py-5 lg:py-6 flex items-center justify-between rounded-t-2xl shadow-lg z-10 flex-shrink-0 border-b-2 border-gray-200">
                            <div className="flex items-center space-x-3">
                                <div className="p-2 bg-blue-100 rounded-lg">
                                    <svg className="w-6 h-6 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                    </svg>
                                </div>
                                <div>
                                    <h2 className="text-2xl font-bold text-black">
                                        {editingSubject ? 'Edit Case ID' : 'Add New Case ID'}
                                    </h2>
                                    <p className="text-sm text-black mt-0.5">
                                        {selectedTrial ? `Trial: ${selectedTrial.trial_id}` : 'Fill in the details below'}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={handleCloseModal}
                                className="p-2 text-black hover:bg-gray-100 rounded-lg transition-colors"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Form Content */}
                        <div className="flex-1 overflow-y-auto bg-white" style={{ maxHeight: 'calc(100vh - 12rem)' }}>
                            <form onSubmit={handleSubmit} className="p-4 sm:p-6 lg:p-8 space-y-6 lg:space-y-8 bg-white">
                                {error && (
                                    <div className="bg-red-50 border-l-4 border-red-500 text-red-800 px-4 py-4 rounded-lg shadow-sm flex items-start space-x-3">
                                        <svg className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <div>
                                            <p className="font-semibold">Error</p>
                                            <p className="text-sm mt-1">{error}</p>
                                        </div>
                                    </div>
                                )}

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Case ID */}
                                    <div className="space-y-2">
                                        <label className="flex items-center text-sm font-semibold text-gray-700">
                                            <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
                                            </svg>
                                            Case ID <span className="text-red-500 ml-1">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            name="case_id"
                                            value={formData.case_id}
                                            onChange={handleInputChange}
                                            required
                                            disabled={!!editingSubject}
                                            className={`w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium transition-all shadow-sm hover:shadow-md ${editingSubject ? 'bg-gray-50 cursor-not-allowed opacity-75' : 'hover:border-gray-400'}`}
                                            placeholder="e.g., CASE-001"
                                        />
                                        {editingSubject && (
                                            <p className="text-xs text-gray-500 mt-1">Case ID cannot be changed</p>
                                        )}
                                    </div>

                                    {/* Subject ID */}
                                    <div className="space-y-2">
                                        <label className="flex items-center text-sm font-semibold text-gray-700">
                                            <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
                                            </svg>
                                            Subject ID
                                        </label>
                                        <input
                                            type="text"
                                            name="subject_id"
                                            value={formData.subject_id}
                                            onChange={handleInputChange}
                                            className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium transition-all shadow-sm hover:shadow-md hover:border-gray-400"
                                            placeholder="e.g., SUB-001"
                                        />
                                    </div>

                                    {/* Status */}
                                    <div className="space-y-2">
                                        <label className="flex items-center text-sm font-semibold text-gray-700">
                                            <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            Status <span className="text-red-500 ml-1">*</span>
                                        </label>
                                        <div className="relative">
                                            <select
                                                name="status"
                                                value={formData.status}
                                                onChange={handleInputChange}
                                                required
                                                className="w-full px-4 py-3 pl-11 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium appearance-none cursor-pointer transition-all shadow-sm hover:shadow-md hover:border-gray-400"
                                            >
                                                {subjectStatuses.map(status => (
                                                    <option key={status.value} value={status.value}>
                                                        {status.label}
                                                    </option>
                                                ))}
                                            </select>
                                            <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            <svg className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                            </svg>
                                        </div>
                                    </div>

                                    {/* Enrollment Date */}
                                    <div className="space-y-2">
                                        <label className="flex items-center text-sm font-semibold text-gray-700">
                                            <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                            </svg>
                                            Enrollment Date
                                        </label>
                                        <div className="relative">
                                            <input
                                                type="date"
                                                name="enrollment_date"
                                                value={formData.enrollment_date}
                                                onChange={handleInputChange}
                                                className="w-full px-4 py-3 pl-11 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium transition-all shadow-sm hover:shadow-md hover:border-gray-400"
                                            />
                                            <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                            </svg>
                                        </div>
                                    </div>

                                    {/* Age at Enrollment */}
                                    <div className="space-y-2">
                                        <label className="flex items-center text-sm font-semibold text-gray-700">
                                            <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                            </svg>
                                            Age at Enrollment
                                        </label>
                                        <input
                                            type="number"
                                            name="age_at_enrollment"
                                            value={formData.age_at_enrollment}
                                            onChange={handleInputChange}
                                            min="0"
                                            max="150"
                                            className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium transition-all shadow-sm hover:shadow-md hover:border-gray-400"
                                            placeholder="e.g., 45"
                                        />
                                    </div>

                                    {/* Gender */}
                                    <div className="space-y-2">
                                        <label className="flex items-center text-sm font-semibold text-gray-700">
                                            <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                            </svg>
                                            Gender
                                        </label>
                                        <div className="relative">
                                            <select
                                                name="gender"
                                                value={formData.gender}
                                                onChange={handleInputChange}
                                                className="w-full px-4 py-3 pl-11 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium appearance-none cursor-pointer transition-all shadow-sm hover:shadow-md hover:border-gray-400"
                                            >
                                                <option value="">-- Select gender --</option>
                                                {genders.map(gender => (
                                                    <option key={gender} value={gender}>
                                                        {gender}
                                                    </option>
                                                ))}
                                            </select>
                                            <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                            </svg>
                                            <svg className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                            </svg>
                                        </div>
                                    </div>
                                </div>

                                {/* Notes */}
                                <div className="space-y-2">
                                    <label className="flex items-center text-sm font-semibold text-gray-700">
                                        <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                        </svg>
                                        Notes
                                    </label>
                                    <textarea
                                        name="notes"
                                        value={formData.notes}
                                        onChange={handleInputChange}
                                        rows={3}
                                        className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium transition-all shadow-sm hover:shadow-md hover:border-gray-400 resize-none"
                                        placeholder="Enter any additional notes..."
                                    />
                                </div>

                                {/* Active Status */}
                                <div className="flex items-center p-4 bg-gray-50 rounded-xl border-2 border-gray-200">
                                    <input
                                        type="checkbox"
                                        name="is_active"
                                        id="subject_is_active"
                                        checked={formData.is_active}
                                        onChange={handleInputChange}
                                        className="w-5 h-5 text-teal-600 border-gray-300 rounded focus:ring-teal-500 focus:ring-2 cursor-pointer"
                                    />
                                    <label htmlFor="subject_is_active" className="ml-3 flex items-center text-sm font-semibold text-gray-700 cursor-pointer">
                                        <svg className="w-4 h-4 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        Active Subject
                                        <span className="ml-2 text-xs text-gray-500">(Subject is currently active and visible)</span>
                                    </label>
                                </div>

                                {/* Form Actions */}
                                <div className="sticky bottom-0 bg-white border-t-2 border-gray-200 -mx-4 sm:-mx-6 lg:-mx-8 -mb-4 sm:-mb-6 lg:-mb-8 px-4 sm:px-6 lg:px-8 py-4 sm:py-5 lg:py-6 rounded-b-2xl shadow-lg flex-shrink-0">
                                    <div className="flex items-center justify-end space-x-4">
                                        <button
                                            type="button"
                                            onClick={handleCloseModal}
                                            className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 font-semibold shadow-sm hover:shadow-md"
                                            disabled={submitting}
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={submitting}
                                            className="px-8 py-3 bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 text-black rounded-xl hover:from-blue-500 hover:via-indigo-500 hover:to-purple-500 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 border-2 border-blue-300"
                                        >
                                            {submitting ? (
                                                <>
                                                    <svg className="animate-spin h-5 w-5 text-black" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                    </svg>
                                                    <span>Saving...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={editingSubject ? "M5 13l4 4L19 7" : "M12 4v16m8-8H4"} />
                                                    </svg>
                                                    <span>{editingSubject ? 'Update Case ID' : 'Create Case ID'}</span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// User Assignments Component
function UserAssignmentsTab({ trials, loading, onRefresh }) {
    const [selectedTrialId, setSelectedTrialId] = useState(null);
    const [assignments, setAssignments] = useState([]);
    const [users, setUsers] = useState([]);
    const [loadingAssignments, setLoadingAssignments] = useState(false);
    const [loadingUsers, setLoadingUsers] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [editingAssignment, setEditingAssignment] = useState(null);
    const [formData, setFormData] = useState({
        user_id: '',
        role: 'principal_investigator',
        notes: '',
        is_active: true
    });
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    const trialRoles = [
        { value: 'principal_investigator', label: 'Principal Investigator' },
        { value: 'clinical_coordinator', label: 'Clinical Coordinator' },
        { value: 'data_coordinator', label: 'Data Coordinator' },
        { value: 'research_assistant', label: 'Research Assistant' },
        { value: 'data_analyst', label: 'Data Analyst' },
        { value: 'monitor', label: 'Monitor' }
    ];

    // Prevent body scroll when modal is open
    React.useEffect(() => {
        if (showModal) {
            document.body.style.overflow = 'hidden';
            const rootElement = document.getElementById('root');
            if (rootElement) {
                rootElement.style.overflow = 'hidden';
            }
        } else {
            document.body.style.overflow = '';
            const rootElement = document.getElementById('root');
            if (rootElement) {
                rootElement.style.overflow = '';
            }
        }
        return () => {
            document.body.style.overflow = '';
            const rootElement = document.getElementById('root');
            if (rootElement) {
                rootElement.style.overflow = '';
            }
        };
    }, [showModal]);

    useEffect(() => {
        loadUsers();
    }, []);

    useEffect(() => {
        if (selectedTrialId) {
            loadAssignments(selectedTrialId);
        } else {
            setAssignments([]);
        }
    }, [selectedTrialId]);

    const loadUsers = async () => {
        try {
            setLoadingUsers(true);
            const usersData = await apiService.get('/api/v1/users');
            setUsers(usersData || []);
        } catch (error) {
            console.error('Failed to load users:', error);
            setUsers([]);
        } finally {
            setLoadingUsers(false);
        }
    };

    const loadAssignments = async (trialId) => {
        try {
            setLoadingAssignments(true);
            const assignmentsData = await apiService.get(`/plugins/clinical/trials/${trialId}/users`);
            setAssignments(assignmentsData || []);
        } catch (error) {
            console.error('Failed to load assignments:', error);
            setAssignments([]);
        } finally {
            setLoadingAssignments(false);
        }
    };

    const handleOpenModal = (assignment = null) => {
        if (!selectedTrialId) {
            alert('Please select a trial first');
            return;
        }
        setEditingAssignment(assignment);
        setError(null);
        if (assignment) {
            setFormData({
                user_id: assignment.user_id || '',
                role: assignment.role || 'principal_investigator',
                notes: assignment.notes || '',
                is_active: assignment.is_active !== undefined ? assignment.is_active : true
            });
        } else {
            setFormData({
                user_id: '',
                role: 'principal_investigator',
                notes: '',
                is_active: true
            });
        }
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setEditingAssignment(null);
        setError(null);
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError(null);

        try {
            console.log('Submitting assignment:', { formData, selectedTrialId });

            // Validate required fields
            if (!formData.user_id) {
                setError('Please select a user');
                setSubmitting(false);
                return;
            }

            const userId = parseInt(formData.user_id);
            if (isNaN(userId)) {
                setError('Invalid user selected');
                setSubmitting(false);
                return;
            }

            if (!formData.role) {
                setError('Please select a role');
                setSubmitting(false);
                return;
            }

            // trial_id comes from URL path, not in request body
            const payload = {
                user_id: userId,
                role: formData.role,
                notes: formData.notes || null,
                is_active: formData.is_active !== undefined ? formData.is_active : true
            };

            console.log('Assignment payload:', payload);
            console.log('Payload JSON:', JSON.stringify(payload));
            console.log('Trial ID from URL:', selectedTrialId);

            if (editingAssignment) {
                console.log(`Updating assignment ${editingAssignment.id}`);
                await apiService.put(`/plugins/clinical/user-trials/${editingAssignment.id}`, payload);
            } else {
                console.log(`Creating assignment for trial ${selectedTrialId}`);
                const result = await apiService.post(`/plugins/clinical/trials/${selectedTrialId}/assign-role`, payload);
                console.log('Assignment created successfully:', result);
            }

            handleCloseModal();
            loadAssignments(selectedTrialId);
        } catch (err) {
            console.error('Failed to save assignment:', err);
            console.error('Error details:', {
                message: err.message,
                response: err.response,
                data: err.response?.data,
                stack: err.stack
            });

            // Handle different error formats - ensure we always get a string
            let errorMessage = 'Failed to save assignment. Please try again.';

            // Try to extract error message from various formats
            // apiService throws Error objects with .message, not axios-style errors
            if (err && typeof err === 'object') {
                // Check for Error object with message
                if (err.message && typeof err.message === 'string') {
                    errorMessage = err.message;
                }
                // Check if it's a plain object that can be stringified
                else if (err.toString && err.toString() !== '[object Object]') {
                    errorMessage = err.toString();
                }
                // Try to extract useful info from the object
                else {
                    // Check if error has a detail property (FastAPI format might be in message)
                    const errorStr = String(err.message || err.detail || err);
                    if (errorStr && errorStr !== '[object Object]') {
                        errorMessage = errorStr;
                    } else {
                        // Last resort: create a meaningful message
                        errorMessage = 'An error occurred while saving the assignment. Please check the console for details.';
                    }
                }
            } else if (typeof err === 'string') {
                errorMessage = err;
            } else {
                errorMessage = 'An unexpected error occurred. Please try again.';
            }

            setError(errorMessage);
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (assignment) => {
        const userName = users.find(u => u.id === assignment.user_id)?.username || 'Unknown User';
        if (!window.confirm(`Are you sure you want to remove user "${userName}" from this trial? This action cannot be undone.`)) {
            return;
        }

        try {
            await apiService.delete(`/plugins/clinical/user-trials/${assignment.id}`);
            loadAssignments(selectedTrialId);
        } catch (err) {
            console.error('Failed to delete assignment:', err);
            alert(err.response?.data?.detail || err.message || 'Failed to delete assignment. Please try again.');
        }
    };

    const getUserName = (userId) => {
        const user = users.find(u => u.id === userId);
        return user ? (user.full_name || user.username || user.email) : 'Unknown User';
    };

    const getUserEmail = (userId) => {
        const user = users.find(u => u.id === userId);
        return user?.email || '';
    };

    const selectedTrial = trials.find(t => t.id === selectedTrialId);

    return (
        <div>
            <div className="flex items-center justify-start gap-6 mb-8">
                <div className="flex-1">
                    <h3 className="text-2xl font-bold text-black mb-1">Manage User Assignments</h3>
                    <p className="text-sm text-black">Assign users to trials with specific roles</p>
                </div>
                <button
                    onClick={() => handleOpenModal(null)}
                    disabled={!selectedTrialId}
                    className={`inline-flex items-center px-6 py-3 rounded-xl transition-all duration-200 font-semibold ${selectedTrialId
                        ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-black hover:from-blue-700 hover:via-indigo-700 hover:to-purple-700 shadow-lg hover:shadow-xl border-2 border-transparent hover:border-blue-400/30 transform hover:-translate-y-0.5'
                        : 'bg-gray-200 text-black cursor-not-allowed'
                        }`}
                >
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                    </svg>
                    Add Assignment
                </button>
            </div>

            {/* Trial Selector */}
            <div className="mb-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-100">
                <label className="block text-sm font-bold text-black mb-3">Select Trial</label>
                <select
                    value={selectedTrialId || ''}
                    onChange={(e) => setSelectedTrialId(e.target.value ? parseInt(e.target.value) : null)}
                    className="block w-full max-w-md px-4 py-3 border-2 border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium"
                >
                    <option value="">-- Select a trial --</option>
                    {trials.map((trial) => (
                        <option key={trial.id} value={trial.id}>
                            {trial.trial_id} - {trial.title}
                        </option>
                    ))}
                </select>
                {selectedTrial && (
                    <div className="mt-4 flex items-center space-x-4 text-sm">
                        <span className="px-3 py-1 bg-teal-100 text-teal-800 rounded-full font-semibold">
                            {selectedTrial.trial_id}
                        </span>
                        <span className="text-black font-medium">{selectedTrial.location}</span>
                    </div>
                )}
            </div>

            {!selectedTrialId ? (
                <div className="text-center py-16 bg-gray-50 rounded-xl border-2 border-dashed border-gray-300">
                    <svg className="mx-auto h-12 w-12 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                    </svg>
                    <h3 className="mt-4 text-lg font-semibold text-black">Select a trial</h3>
                    <p className="mt-2 text-sm text-black">Please select a trial from above to manage user assignments</p>
                </div>
            ) : loadingAssignments ? (
                <div className="text-center py-16">
                    <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-teal-200 border-t-teal-600"></div>
                    <p className="text-black mt-4 font-medium">Loading assignments...</p>
                </div>
            ) : assignments.length > 0 ? (
                <div className="overflow-hidden rounded-xl border border-gray-200 shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                                <tr>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-black uppercase tracking-wider">User</th>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-black uppercase tracking-wider">Email</th>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-black uppercase tracking-wider">Role</th>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-black uppercase tracking-wider">Assigned Date</th>
                                    <th className="px-6 py-4 text-right text-xs font-bold text-black uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-100">
                                {assignments.map((assignment) => (
                                    <tr key={assignment.id} className="hover:bg-blue-50/50 transition-colors duration-150">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <div className="flex-shrink-0 h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                                                    <span className="text-teal-800 font-semibold text-sm">
                                                        {getUserName(assignment.user_id).charAt(0).toUpperCase()}
                                                    </span>
                                                </div>
                                                <div className="ml-4">
                                                    <div className="text-sm font-bold text-black">{getUserName(assignment.user_id)}</div>
                                                    <div className="text-sm text-gray-500">{assignment.user?.username || ''}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="text-sm text-black">{getUserEmail(assignment.user_id)}</div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <select
                                                value={assignment.role || 'principal_investigator'}
                                                onChange={async (e) => {
                                                    try {
                                                        await apiService.put(`/plugins/clinical/user-trials/${assignment.id}`, {
                                                            role: e.target.value
                                                        });
                                                        loadAssignments(selectedTrialId);
                                                    } catch (err) {
                                                        console.error('Failed to update role:', err);
                                                        alert(err.response?.data?.detail || 'Failed to update role');
                                                    }
                                                }}
                                                className={`px-3 py-1 text-xs leading-5 font-bold rounded-lg border-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all hover:shadow-md ${assignment.role === 'principal_investigator' ? 'bg-purple-100 text-purple-800 border-purple-300 hover:bg-purple-200' :
                                                    assignment.role === 'clinical_coordinator' ? 'bg-teal-100 text-teal-800 border-teal-300 hover:bg-teal-200' :
                                                        assignment.role === 'data_coordinator' ? 'bg-green-100 text-green-800 border-green-300 hover:bg-green-200' :
                                                            assignment.role === 'data_analyst' ? 'bg-yellow-100 text-yellow-800 border-yellow-300 hover:bg-yellow-200' :
                                                                assignment.role === 'research_assistant' ? 'bg-pink-100 text-pink-800 border-pink-300 hover:bg-pink-200' :
                                                                    assignment.role === 'monitor' ? 'bg-indigo-100 text-indigo-800 border-indigo-300 hover:bg-indigo-200' :
                                                                        'bg-gray-100 text-gray-800 border-gray-300 hover:bg-gray-200'
                                                    }`}
                                            >
                                                {trialRoles.map(role => (
                                                    <option key={role.value} value={role.value}>
                                                        {role.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-black">
                                            {assignment.assigned_date ? new Date(assignment.assigned_date).toLocaleDateString() : <span className="text-black">N/A</span>}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            <div className="flex items-center justify-end space-x-3">
                                                <button
                                                    onClick={() => handleOpenModal(assignment)}
                                                    className="inline-flex items-center px-3 py-1.5 text-teal-600 hover:text-teal-800 hover:bg-teal-50 rounded-lg transition-all duration-150 font-medium"
                                                >
                                                    <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                    </svg>
                                                    Edit
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(assignment)}
                                                    className="inline-flex items-center px-3 py-1.5 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-all duration-150 font-medium"
                                                >
                                                    <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                <div className="text-center py-16 bg-gray-50 rounded-xl border-2 border-dashed border-gray-300">
                    <svg className="mx-auto h-12 w-12 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    <h3 className="mt-4 text-lg font-semibold text-black">No assignments found</h3>
                    <p className="mt-2 text-sm text-black mb-6">Get started by assigning a user to this trial.</p>
                    <button
                        onClick={() => handleOpenModal(null)}
                        className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-teal-600 to-emerald-600 text-white rounded-lg hover:from-teal-700 hover:to-emerald-700 transition-colors font-medium"
                    >
                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Add Assignment
                    </button>
                </div>
            )}

            {/* Assignment Modal */}
            {showModal && (
                <div
                    className="fixed inset-0 bg-black flex items-center justify-center z-[99999] p-2 sm:p-4 overflow-y-auto"
                    onClick={handleCloseModal}
                    style={{
                        zIndex: 99999,
                        backgroundColor: 'rgba(0, 0, 0, 0.9)',
                        backdropFilter: 'blur(8px)',
                        WebkitBackdropFilter: 'blur(8px)',
                        alignItems: 'flex-start',
                        paddingTop: '2rem',
                        paddingBottom: '2rem'
                    }}
                >
                    <div
                        className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full my-auto overflow-hidden flex flex-col relative"
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            zIndex: 100000,
                            backgroundColor: '#ffffff',
                            maxHeight: 'calc(100vh - 4rem)',
                            marginTop: 'auto',
                            marginBottom: 'auto'
                        }}
                    >
                        {/* Header */}
                        <div className="sticky top-0 bg-gradient-to-r from-gray-50 via-white to-gray-50 px-4 sm:px-6 lg:px-8 py-4 sm:py-5 lg:py-6 flex items-center justify-between rounded-t-2xl shadow-lg z-10 flex-shrink-0 border-b-2 border-gray-200">
                            <div className="flex items-center space-x-3">
                                <div className="p-2 bg-blue-100 rounded-lg">
                                    <svg className="w-6 h-6 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                    </svg>
                                </div>
                                <div>
                                    <h2 className="text-2xl font-bold text-black">
                                        {editingAssignment ? 'Edit User Assignment' : 'Assign User to Trial'}
                                    </h2>
                                    <p className="text-sm text-black mt-0.5">
                                        {selectedTrial ? `Trial: ${selectedTrial.trial_id}` : 'Fill in the details below'}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={handleCloseModal}
                                className="p-2 text-black hover:bg-gray-100 rounded-lg transition-colors"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Form Content */}
                        <div className="flex-1 overflow-y-auto bg-white" style={{ maxHeight: 'calc(100vh - 12rem)' }}>
                            <form onSubmit={handleSubmit} className="p-4 sm:p-6 lg:p-8 space-y-6 lg:space-y-8 bg-white">
                                {error && (
                                    <div className="bg-red-50 border-l-4 border-red-500 text-red-800 px-4 py-4 rounded-lg shadow-sm flex items-start space-x-3">
                                        <svg className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <div>
                                            <p className="font-semibold">Error</p>
                                            <p className="text-sm mt-1">{error}</p>
                                        </div>
                                    </div>
                                )}

                                <div className="space-y-6">
                                    {/* User Selection */}
                                    <div className="space-y-2">
                                        <label className="flex items-center text-sm font-semibold text-gray-700">
                                            <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                            </svg>
                                            User <span className="text-red-500 ml-1">*</span>
                                        </label>
                                        <div className="relative">
                                            <select
                                                name="user_id"
                                                value={formData.user_id}
                                                onChange={handleInputChange}
                                                required
                                                disabled={!!editingAssignment}
                                                className={`w-full px-4 py-3 pl-11 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium appearance-none cursor-pointer transition-all shadow-sm hover:shadow-md hover:border-gray-400 ${editingAssignment ? 'bg-gray-50 cursor-not-allowed opacity-75' : ''}`}
                                            >
                                                <option value="">-- Select a user --</option>
                                                {users.map((user) => (
                                                    <option key={user.id} value={user.id}>
                                                        {user.full_name || user.username} ({user.email})
                                                    </option>
                                                ))}
                                            </select>
                                            <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                            </svg>
                                            <svg className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                            </svg>
                                        </div>
                                        {editingAssignment && (
                                            <p className="text-xs text-gray-500 mt-1">User cannot be changed</p>
                                        )}
                                    </div>

                                    {/* Role Selection */}
                                    <div className="space-y-2">
                                        <label className="flex items-center text-sm font-semibold text-gray-700">
                                            <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                            </svg>
                                            Role <span className="text-red-500 ml-1">*</span>
                                        </label>
                                        <div className="relative">
                                            <select
                                                name="role"
                                                value={formData.role}
                                                onChange={handleInputChange}
                                                required
                                                className="w-full px-4 py-3 pl-11 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium appearance-none cursor-pointer transition-all shadow-sm hover:shadow-md hover:border-gray-400"
                                            >
                                                {trialRoles.map(role => (
                                                    <option key={role.value} value={role.value}>
                                                        {role.label}
                                                    </option>
                                                ))}
                                            </select>
                                            <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                            </svg>
                                            <svg className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                            </svg>
                                        </div>
                                    </div>

                                    {/* Notes */}
                                    <div className="space-y-2">
                                        <label className="flex items-center text-sm font-semibold text-gray-700">
                                            <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                            </svg>
                                            Notes
                                        </label>
                                        <textarea
                                            name="notes"
                                            value={formData.notes}
                                            onChange={handleInputChange}
                                            rows={3}
                                            className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white font-medium transition-all shadow-sm hover:shadow-md hover:border-gray-400 resize-none"
                                            placeholder="Enter any additional notes..."
                                        />
                                    </div>

                                    {/* Active Status */}
                                    <div className="flex items-center p-4 bg-gray-50 rounded-xl border-2 border-gray-200">
                                        <input
                                            type="checkbox"
                                            name="is_active"
                                            id="assignment_is_active"
                                            checked={formData.is_active}
                                            onChange={handleInputChange}
                                            className="w-5 h-5 text-teal-600 border-gray-300 rounded focus:ring-teal-500 focus:ring-2 cursor-pointer"
                                        />
                                        <label htmlFor="assignment_is_active" className="ml-3 flex items-center text-sm font-semibold text-gray-700 cursor-pointer">
                                            <svg className="w-4 h-4 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            Active Assignment
                                            <span className="ml-2 text-xs text-gray-500">(Assignment is currently active)</span>
                                        </label>
                                    </div>
                                </div>

                                {/* Form Actions */}
                                <div className="sticky bottom-0 bg-white border-t-2 border-gray-200 -mx-4 sm:-mx-6 lg:-mx-8 -mb-4 sm:-mb-6 lg:-mb-8 px-4 sm:px-6 lg:px-8 py-4 sm:py-5 lg:py-6 rounded-b-2xl shadow-lg flex-shrink-0">
                                    <div className="flex items-center justify-end space-x-4">
                                        <button
                                            type="button"
                                            onClick={handleCloseModal}
                                            className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 font-semibold shadow-sm hover:shadow-md"
                                            disabled={submitting}
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={submitting}
                                            className="px-8 py-3 bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 text-black rounded-xl hover:from-blue-500 hover:via-indigo-500 hover:to-purple-500 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 border-2 border-blue-300"
                                        >
                                            {submitting ? (
                                                <>
                                                    <svg className="animate-spin h-5 w-5 text-black" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                    </svg>
                                                    <span>Saving...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={editingAssignment ? "M5 13l4 4L19 7" : "M12 4v16m8-8H4"} />
                                                    </svg>
                                                    <span>{editingAssignment ? 'Update Assignment' : 'Create Assignment'}</span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// Plugin System Roles Management Component
function PluginSystemRolesTab() {
    const [users, setUsers] = useState([]);
    const [clinicalRoles, setClinicalRoles] = useState([]);
    const [allPermissions, setAllPermissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [showRoleModal, setShowRoleModal] = useState(false);
    const [editingRole, setEditingRole] = useState(null);
    const [roleFormData, setRoleFormData] = useState({
        name: '',
        description: ''
    });
    const [loadingPermissions, setLoadingPermissions] = useState({});

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            setLoading(true);
            setError(null);

            // Fetch all users
            const usersData = await apiService.getUsers();
            setUsers(usersData || []);

            // Fetch all roles and filter for clinical plugin system roles
            // Only show clinical_admin and clinical_viewer as system roles - all other roles are trial-specific
            const allRoles = await apiService.getRoles();
            const clinicalPluginRoles = (allRoles || []).filter(role =>
                role.plugin_name === 'clinical' &&
                (role.name === 'clinical_admin' || role.name === 'clinical_viewer')
            );
            setClinicalRoles(clinicalPluginRoles);

            // Fetch all permissions (filtered for clinical.* permissions)
            const permissions = await apiService.getAllPermissions();
            const clinicalPermissions = (permissions || []).filter(perm =>
                perm.name && perm.name.startsWith('clinical.')
            );
            setAllPermissions(clinicalPermissions);

        } catch (err) {
            console.error('Failed to load data:', err);
            setError(err.message || 'Failed to load data');
        } finally {
            setLoading(false);
        }
    };

    const handleAssignRole = async (userId, roleId) => {
        try {
            await apiService.assignRole(userId, roleId);
            await loadData(); // Reload to refresh user roles
        } catch (err) {
            console.error('Failed to assign role:', err);
            alert(`Failed to assign role: ${err.message || 'Unknown error'}`);
        }
    };

    const handleRemoveRole = async (userId, roleId) => {
        try {
            await apiService.removeRole(userId, roleId);
            await loadData(); // Reload to refresh user roles
        } catch (err) {
            console.error('Failed to remove role:', err);
            alert(`Failed to remove role: ${err.message || 'Unknown error'}`);
        }
    };

    const getUserClinicalRoles = (user) => {
        // Only show valid system roles: clinical_admin and clinical_viewer
        // Filter out old roles that were removed (principal_investigator, clinical_coordinator, data_analyst)
        const validSystemRoles = ['clinical_admin', 'clinical_viewer'];
        return (user.roles || []).filter(role =>
            role.plugin_name === 'clinical' &&
            validSystemRoles.includes(role.name)
        );
    };

    const handleCreateOrUpdateRole = async (e) => {
        e.preventDefault();
        try {
            if (editingRole) {
                // Update existing role
                await apiService.updateRole(editingRole.id, {
                    name: roleFormData.name,
                    description: roleFormData.description
                });
                await loadData();
                setShowRoleModal(false);
                setEditingRole(null);
                setRoleFormData({ name: '', description: '' });
            } else {
                // Create new role
                const newRole = await apiService.createRole({
                    name: roleFormData.name,
                    description: roleFormData.description,
                    plugin_name: 'clinical',
                    is_system_role: false
                });
                // Reload data to get the full role with permissions
                await loadData();
                // Find the newly created role in the updated list
                const updatedRoles = await apiService.getRoles();
                const clinicalPluginRoles = (updatedRoles || []).filter(role =>
                    role.plugin_name === 'clinical'
                );
                const createdRole = clinicalPluginRoles.find(r => r.id === newRole.id);
                if (createdRole) {
                    setEditingRole(createdRole);
                    setRoleFormData({
                        name: createdRole.name,
                        description: createdRole.description || ''
                    });
                    // Keep modal open for permission management
                } else {
                    setShowRoleModal(false);
                    setRoleFormData({ name: '', description: '' });
                }
            }
        } catch (err) {
            console.error('Failed to save role:', err);
            alert(`Failed to save role: ${err.message || 'Unknown error'}`);
        }
    };

    const handleDeleteRole = async (role) => {
        if (!confirm(`Delete role "${role.name}"? This cannot be undone.`)) return;
        if (role.is_system_role) {
            alert('System roles cannot be deleted');
            return;
        }
        try {
            await apiService.deleteRole(role.id);
            await loadData();
        } catch (err) {
            console.error('Failed to delete role:', err);
            alert(`Failed to delete role: ${err.message || 'Unknown error'}`);
        }
    };

    const togglePermission = async (roleId, permissionId, isAssigned) => {
        // Set loading state for this specific permission
        setLoadingPermissions(prev => ({ ...prev, [permissionId]: true }));

        try {
            if (isAssigned) {
                await apiService.removePermissionFromRole(roleId, permissionId);
            } else {
                await apiService.assignPermissionToRole(roleId, permissionId);
            }

            // Reload data to refresh role permissions
            await loadData();
        } catch (error) {
            console.error('Failed to toggle permission:', error);
            alert(`Failed to update permission: ${error.message || 'Unknown error'}`);
        } finally {
            // Clear loading state
            setTimeout(() => {
                setLoadingPermissions(prev => ({ ...prev, [permissionId]: false }));
            }, 300);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-12">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading system roles...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                <p>Error: {error}</p>
                <button
                    onClick={loadData}
                    className="mt-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                >
                    Retry
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Available Roles Info */}
            <div className="bg-white rounded-lg border border-gray-200 p-4">
                <div className="flex justify-between items-center mb-3">
                    <h3 className="text-md font-semibold text-gray-900">Available Clinical Plugin Roles</h3>
                    <button
                        onClick={() => {
                            setEditingRole(null);
                            setRoleFormData({ name: '', description: '' });
                            setShowRoleModal(true);
                        }}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                    >
                        + Add New Role
                    </button>
                </div>
                {clinicalRoles.length > 0 ? (
                    <div className="space-y-4">
                        {clinicalRoles.map(role => (
                            <div key={role.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                                <div className="flex items-start justify-between mb-2">
                                    <div className="flex-1">
                                        <h4 className="text-sm font-semibold text-gray-900">
                                            {role.name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                        </h4>
                                        {role.description && (
                                            <p className="text-xs text-gray-600 mt-1">{role.description}</p>
                                        )}
                                    </div>
                                    <div className="flex space-x-2 ml-4">
                                        <button
                                            onClick={() => {
                                                setEditingRole(role);
                                                setRoleFormData({
                                                    name: role.name,
                                                    description: role.description || ''
                                                });
                                                setShowRoleModal(true);
                                            }}
                                            className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                                        >
                                            Edit
                                        </button>
                                        <button
                                            onClick={() => handleDeleteRole(role)}
                                            disabled={role.is_system_role}
                                            className={`px-3 py-1 text-xs rounded transition-colors ${role.is_system_role
                                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                                : 'bg-red-100 text-red-700 hover:bg-red-200'
                                                }`}
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                                {role.permissions && role.permissions.length > 0 && (
                                    <div className="mt-3">
                                        <p className="text-xs font-medium text-gray-700 mb-2">Permissions:</p>
                                        <div className="flex flex-wrap gap-1.5">
                                            {role.permissions.map((permission, idx) => {
                                                // Extract action from permission name (e.g., "clinical.trials.create" -> "create")
                                                const parts = permission.name.split('.');
                                                const action = parts[parts.length - 1];
                                                const resource = parts.slice(0, -1).join('.');

                                                // Map actions to icons/badges
                                                const actionColors = {
                                                    'create': 'bg-green-100 text-green-800',
                                                    'read': 'bg-teal-100 text-teal-800',
                                                    'update': 'bg-yellow-100 text-yellow-800',
                                                    'delete': 'bg-red-100 text-red-800',
                                                    'manage': 'bg-purple-100 text-purple-800',
                                                    'admin': 'bg-indigo-100 text-indigo-800',
                                                    'access': 'bg-gray-100 text-gray-800'
                                                };

                                                const colorClass = actionColors[action] || 'bg-gray-100 text-gray-800';

                                                return (
                                                    <span
                                                        key={idx}
                                                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${colorClass}`}
                                                        title={permission.description || permission.name}
                                                    >
                                                        <span className="mr-1">
                                                            {action === 'create' && '➕'}
                                                            {action === 'read' && '👁️'}
                                                            {action === 'update' && '✏️'}
                                                            {action === 'delete' && '🗑️'}
                                                            {action === 'manage' && '⚙️'}
                                                            {action === 'admin' && '🔐'}
                                                            {!['create', 'read', 'update', 'delete', 'manage', 'admin'].includes(action) && '✓'}
                                                        </span>
                                                        {action}
                                                        {resource && (
                                                            <span className="ml-1 text-gray-500">({resource})</span>
                                                        )}
                                                    </span>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-sm text-gray-500 space-y-2">
                        <p>No clinical system roles found. The clinical plugin should automatically create the <strong>clinical_admin</strong> and <strong>clinical_viewer</strong> roles on initialization.</p>
                        <p className="text-xs text-gray-400">
                            <strong>Note:</strong> Trial-specific roles (Principal Investigator, Clinical Coordinator, Data Analyst, etc.) are assigned per-trial through the "Trial Assignments" tab, not here.
                        </p>
                    </div>
                )}
            </div>

            {/* Users Table */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
                    <h3 className="text-lg font-semibold text-gray-900">Users</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    User
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Current Clinical Roles
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {users.length === 0 ? (
                                <tr>
                                    <td colSpan="3" className="px-6 py-4 text-center text-sm text-gray-500">
                                        No users found
                                    </td>
                                </tr>
                            ) : (
                                users.map(user => {
                                    const userClinicalRoles = getUserClinicalRoles(user);
                                    return (
                                        <tr key={user.id} className="hover:bg-gray-50">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div>
                                                    <div className="text-sm font-medium text-gray-900">{user.username}</div>
                                                    <div className="text-sm text-gray-500">{user.email}</div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-wrap gap-2">
                                                    {userClinicalRoles.length > 0 ? (
                                                        userClinicalRoles.map(role => (
                                                            <span
                                                                key={role.id}
                                                                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800"
                                                            >
                                                                {role.name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                                                <button
                                                                    onClick={() => handleRemoveRole(user.id, role.id)}
                                                                    className="ml-2 text-purple-600 hover:text-purple-900"
                                                                    title="Remove role"
                                                                >
                                                                    ×
                                                                </button>
                                                            </span>
                                                        ))
                                                    ) : (
                                                        <span className="text-xs text-gray-400">No clinical roles</span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                                                <button
                                                    onClick={() => {
                                                        setSelectedUser(user);
                                                        setShowModal(true);
                                                    }}
                                                    className="text-teal-600 hover:text-teal-900 font-medium"
                                                >
                                                    Manage Roles
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Role Create/Edit Modal */}
            {showRoleModal && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
                    <div className="relative top-10 mx-auto p-5 border w-[600px] shadow-lg rounded-md bg-white">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-medium text-gray-900">
                                {editingRole ? `Edit Role: ${editingRole.name}` : 'Create New Clinical Role'}
                            </h3>
                            <button
                                onClick={() => {
                                    setShowRoleModal(false);
                                    setEditingRole(null);
                                    setRoleFormData({ name: '', description: '' });
                                }}
                                className="text-gray-400 hover:text-gray-600"
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleCreateOrUpdateRole}>
                            <div className="space-y-4 max-h-[600px] overflow-y-auto">
                                {!editingRole && (
                                    <>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Role Name</label>
                                            <input
                                                type="text"
                                                required
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                                value={roleFormData.name}
                                                onChange={(e) => setRoleFormData({ ...roleFormData, name: e.target.value })}
                                                placeholder="e.g., clinical_coordinator"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                                            <textarea
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                                rows="3"
                                                value={roleFormData.description}
                                                onChange={(e) => setRoleFormData({ ...roleFormData, description: e.target.value })}
                                                placeholder="Describe the role's purpose"
                                            />
                                        </div>
                                    </>
                                )}

                                {/* Permission Management - Only show when editing existing role */}
                                {editingRole && (
                                    <div>
                                        <h4 className="text-sm font-medium text-gray-900 mb-3">Permissions</h4>
                                        <div className="space-y-2">
                                            {allPermissions.length > 0 ? (
                                                allPermissions.map((permission) => {
                                                    const isAssigned = editingRole.permissions?.some(p => p.id === permission.id);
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
                                                                onClick={() => togglePermission(editingRole.id, permission.id, isAssigned)}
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
                                                    );
                                                })
                                            ) : (
                                                <p className="text-sm text-gray-500">No clinical permissions available</p>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-end space-x-3 mt-6">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowRoleModal(false);
                                        setEditingRole(null);
                                        setRoleFormData({ name: '', description: '' });
                                    }}
                                    className="btn-secondary"
                                >
                                    {editingRole ? 'Close' : 'Cancel'}
                                </button>
                                {!editingRole && (
                                    <button
                                        type="submit"
                                        className="btn-primary"
                                    >
                                        Create Role
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Role Assignment Modal */}
            {showModal && selectedUser && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
                    <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-medium text-gray-900">
                                Manage Roles for {selectedUser.username}
                            </h3>
                            <button
                                onClick={() => {
                                    setShowModal(false);
                                    setSelectedUser(null);
                                }}
                                className="text-gray-400 hover:text-gray-600"
                            >
                                ×
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Current Clinical Roles
                                </label>
                                <div className="flex flex-wrap gap-2">
                                    {getUserClinicalRoles(selectedUser).length > 0 ? (
                                        getUserClinicalRoles(selectedUser).map(role => (
                                            <span
                                                key={role.id}
                                                className="inline-flex items-center px-3 py-1 rounded text-sm bg-red-100 text-red-800"
                                            >
                                                × {role.name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                                <button
                                                    onClick={() => {
                                                        handleRemoveRole(selectedUser.id, role.id);
                                                        setShowModal(false);
                                                        setSelectedUser(null);
                                                    }}
                                                    className="ml-2 text-red-600 hover:text-red-900"
                                                >
                                                    Remove
                                                </button>
                                            </span>
                                        ))
                                    ) : (
                                        <p className="text-sm text-gray-500">No clinical roles assigned</p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Add Role
                                </label>
                                <div className="space-y-2">
                                    {clinicalRoles
                                        .filter(role => {
                                            const userRoles = getUserClinicalRoles(selectedUser);
                                            return !userRoles.some(ur => ur.id === role.id);
                                        })
                                        .map(role => (
                                            <div key={role.id} className="border border-gray-200 rounded-lg p-3 hover:bg-gray-50">
                                                <div className="flex items-start justify-between">
                                                    <div className="flex-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                handleAssignRole(selectedUser.id, role.id);
                                                                setShowModal(false);
                                                                setSelectedUser(null);
                                                            }}
                                                            className="text-sm font-semibold text-teal-600 hover:text-teal-800 mb-1"
                                                        >
                                                            + {role.name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                                        </button>
                                                        {role.description && (
                                                            <p className="text-xs text-gray-600 mb-2">{role.description}</p>
                                                        )}
                                                        {role.permissions && role.permissions.length > 0 && (
                                                            <div className="flex flex-wrap gap-1 mt-2">
                                                                {role.permissions.slice(0, 5).map((permission, idx) => {
                                                                    const parts = permission.name.split('.');
                                                                    const action = parts[parts.length - 1];
                                                                    const actionColors = {
                                                                        'create': 'bg-green-100 text-green-700',
                                                                        'read': 'bg-teal-100 text-teal-700',
                                                                        'update': 'bg-yellow-100 text-yellow-700',
                                                                        'delete': 'bg-red-100 text-red-700',
                                                                        'manage': 'bg-purple-100 text-purple-700',
                                                                        'admin': 'bg-indigo-100 text-indigo-700',
                                                                        'access': 'bg-gray-100 text-gray-700'
                                                                    };
                                                                    const colorClass = actionColors[action] || 'bg-gray-100 text-gray-700';
                                                                    return (
                                                                        <span
                                                                            key={idx}
                                                                            className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs ${colorClass}`}
                                                                        >
                                                                            {action}
                                                                        </span>
                                                                    );
                                                                })}
                                                                {role.permissions.length > 5 && (
                                                                    <span className="text-xs text-gray-500">
                                                                        +{role.permissions.length - 5} more
                                                                    </span>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    {clinicalRoles
                                        .filter(role => {
                                            const userRoles = getUserClinicalRoles(selectedUser);
                                            return !userRoles.some(ur => ur.id === role.id);
                                        }).length === 0 && (
                                            <p className="text-sm text-gray-500">All roles already assigned</p>
                                        )}
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end mt-6">
                            <button
                                onClick={() => {
                                    setShowModal(false);
                                    setSelectedUser(null);
                                }}
                                className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ClinicalAdminPage;

