/**
 * Clinical Dashboard Component
 * Role-based dashboard that shows different views based on selected trial/role
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useClinicalTrial } from '../contexts/ClinicalTrialContext';
import { useAuth } from '../../../../frontend/src/contexts/AuthContext';
import apiService from '../../../../frontend/src/services/api';

function ClinicalDashboard() {
    const { selectedTrial, userTrials, loading: contextLoading } = useClinicalTrial();
    const { user } = useAuth(); // Get user with system roles
    const [trials, setTrials] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [totalSubjects, setTotalSubjects] = useState(0);
    const [stats, setStats] = useState({
        totalTrials: 0,
        activeTrials: 0,
        myTrials: 0,
        completedTrials: 0,
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Debug: Log when selectedTrial from context changes
    useEffect(() => {
        console.log('📊 ClinicalDashboard selectedTrial changed:', {
            trialId: selectedTrial?.trial?.id,
            trialIdentifier: selectedTrial?.trial?.trial_id,
            role: selectedTrial?.role,
            hasTrial: !!selectedTrial,
            hasTrialObject: !!selectedTrial?.trial
        });
    }, [selectedTrial]);

    // Normalize role - MUST be done before any early returns (Rules of Hooks)
    const roleRaw = selectedTrial?.role;
    const roleStr = typeof roleRaw === 'object' && roleRaw?.value 
        ? String(roleRaw.value)
        : String(roleRaw || '');
    const normalizedRole = roleStr.toUpperCase();
    const trial = selectedTrial?.trial;
    
    // Check if user has clinical_admin system role (not trial-specific role)
    const userRoles = user?.roles || [];
    const roleNames = userRoles.map(r => r?.name || '').filter(Boolean);
    const isAdmin = userRoles.some(role => {
        const roleName = (role?.name || '').toLowerCase().trim();
        return roleName === 'clinical_admin' || roleName === 'clinicaladmin';
    }) || false;
    
    // Debug: Log user roles and admin check
    useEffect(() => {
        console.log('🔍 ADMIN CHECK DEBUG:', {
            user: user?.email || user?.username,
            userRoles: roleNames,
            isAdmin,
            selectedTrialRole: normalizedRole,
            userRolesFull: userRoles,
            hasUser: !!user,
            userRolesCount: userRoles.length
        });
    }, [user, roleNames, isAdmin, normalizedRole]);
    
    const isPI = normalizedRole === 'PRINCIPAL_INVESTIGATOR';
    const isCoordinator = normalizedRole === 'CLINICAL_COORDINATOR';
    const isDataAnalyst = normalizedRole === 'DATA_ANALYST';
    const isMonitor = normalizedRole === 'MONITOR';
    const isDataCoordinator = normalizedRole === 'DATA_COORDINATOR';
    const isResearchAssistant = normalizedRole === 'RESEARCH_ASSISTANT';

    const loadDashboardData = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);

            // Load all trials user has access to
            const trialsData = await apiService.get('/plugins/clinical/trials');
            setTrials(trialsData || []);

            // Load subjects for selected trial
            if (selectedTrial && selectedTrial.trial) {
                try {
                    const subjectsData = await apiService.get(`/plugins/clinical/trials/${selectedTrial.trial.id}/subjects`);
                    setSubjects(subjectsData.subjects || []);
                    setTotalSubjects(subjectsData.total_subjects || 0);
                } catch (subjErr) {
                    console.error('Failed to load subjects:', subjErr);
                    setSubjects([]);
                    setTotalSubjects(0);
                }
            } else {
                setSubjects([]);
                setTotalSubjects(0);
            }

            // Calculate stats based on user's role and trials
            const activeTrials = trialsData.filter(t => t.status === 'active' || t.status === 'recruiting');
            const completedTrials = trialsData.filter(t => t.status === 'completed');
            
            // Filter by user's role in selected trial
            const myTrials = userTrials.filter(ut => {
                if (selectedTrial) {
                    // Convert role to string for comparison (in case it's an enum)
                    const selectedRole = String(selectedTrial.role || '').toUpperCase();
                    const userRole = String(ut.role || '').toUpperCase();
                    
                    // If user is admin or principal investigator, show all their trials
                    if (selectedRole === 'PRINCIPAL_INVESTIGATOR' || 
                        selectedRole === 'CLINICAL_ADMIN') {
                        return true;
                    }
                    // Otherwise, show only trials where they have similar role
                    return userRole === selectedRole;
                }
                return true;
            });

            setStats({
                totalTrials: trialsData.length,
                activeTrials: activeTrials.length,
                myTrials: myTrials.length,
                completedTrials: completedTrials.length,
            });
        } catch (err) {
            console.error('Failed to load dashboard data:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [selectedTrial, userTrials]);

    // Use a ref to track the previous selectedTrial to force updates
    const prevSelectedTrialRef = useRef(null);
    
    // Create a stable key from selectedTrial to detect changes
    const selectedTrialKey = selectedTrial && selectedTrial.trial
        ? `${selectedTrial.trial.id}-${selectedTrial.role}`
        : null;
    
    // Effect to reload data when selectedTrial changes (trial ID or role)
    // This ensures the dashboard updates when a different trial is selected
    useEffect(() => {
        const currentTrialId = selectedTrial?.trial?.id;
        const currentRole = selectedTrial?.role;
        const previousTrialId = prevSelectedTrialRef.current?.trial?.id;
        const previousRole = prevSelectedTrialRef.current?.role;
        
        // Check if selectedTrial actually changed (by comparing IDs and roles)
        const hasTrialChanged = prevSelectedTrialRef.current === null || 
            prevSelectedTrialRef.current?.trial?.id !== selectedTrial?.trial?.id ||
            prevSelectedTrialRef.current?.role !== selectedTrial?.role;
        
        console.log('🔍 Effect triggered:', {
            selectedTrialKey,
            currentTrialId,
            currentRole,
            previousTrialId,
            previousRole,
            hasTrialChanged,
            hasSelectedTrial: !!selectedTrial,
            hasTrialObject: !!selectedTrial?.trial
        });
        
        if (!selectedTrial || !selectedTrial.trial) {
            console.log('⚠️ No trial selected, clearing data');
            // Clear data if no trial selected
            setSubjects([]);
            setTotalSubjects(0);
            setLoading(false);
            // Update ref even when clearing
            prevSelectedTrialRef.current = selectedTrial;
            return;
        }

        // Only proceed if trial actually changed or this is the first load
        if (!hasTrialChanged && prevSelectedTrialRef.current !== null) {
            console.log('⏭️ Trial unchanged, skipping reload');
            return;
        }
        
        // Update the ref to current value AFTER we've determined it changed
        prevSelectedTrialRef.current = selectedTrial;

        const trialId = selectedTrial.trial.id;
        const role = selectedTrial.role;
        
        console.log('🔄 Trial changed, reloading dashboard data:', {
            trialId: trialId,
            trialIdentifier: selectedTrial.trial.trial_id,
            role: role,
            selectedTrialKey: selectedTrialKey
        });
        
        // Clear previous data immediately for better UX
        setSubjects([]);
        setTotalSubjects(0);
        setLoading(true);
        
        // Load new data asynchronously
        const loadData = async () => {
            try {
                // Load all trials user has access to
                const trialsData = await apiService.get('/plugins/clinical/trials');
                setTrials(trialsData || []);

                // Load subjects for selected trial
                try {
                    const subjectsData = await apiService.get(`/plugins/clinical/trials/${trialId}/subjects`);
                    console.log('✅ Subjects loaded:', {
                        trialId,
                        count: subjectsData.total_subjects,
                        subjects: subjectsData.subjects?.length || 0
                    });
                    setSubjects(subjectsData.subjects || []);
                    setTotalSubjects(subjectsData.total_subjects || 0);
                } catch (subjErr) {
                    console.error('Failed to load subjects:', subjErr);
                    setSubjects([]);
                    setTotalSubjects(0);
                }

                // Calculate stats based on user's role and trials
                const activeTrials = trialsData.filter(t => t.status === 'active' || t.status === 'recruiting');
                const completedTrials = trialsData.filter(t => t.status === 'completed');
                
                // Filter by user's role in selected trial
                const myTrials = userTrials.filter(ut => {
                    const userRole = String(ut.role || '').toUpperCase();
                    const selectedRoleStr = String(role || '').toUpperCase();
                    
                    // If user is admin or principal investigator, show all their trials
                    if (selectedRoleStr === 'PRINCIPAL_INVESTIGATOR' || 
                        selectedRoleStr === 'CLINICAL_ADMIN') {
                        return true;
                    }
                    // Otherwise, show only trials where they have similar role
                    return userRole === selectedRoleStr;
                });

                setStats({
                    totalTrials: trialsData.length,
                    activeTrials: activeTrials.length,
                    myTrials: myTrials.length,
                    completedTrials: completedTrials.length,
                });
            } catch (err) {
                console.error('Failed to load dashboard data:', err);
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        
        loadData();
        
        // Cleanup function to cancel if component unmounts or trial changes
        return () => {
            console.log('🧹 Cleaning up data load for trial:', trialId);
        };
    }, [selectedTrial, selectedTrialKey, userTrials]); // Use selectedTrial object directly + key

    // Debug: Log role changes - MUST be before early returns (Rules of Hooks)
    useEffect(() => {
        if (selectedTrial) {
            console.log('🔍 Dashboard role changed:', {
                raw: roleRaw,
                roleStr,
                normalizedRole,
                trialId: trial?.trial_id,
                roleChecks: {
                    isAdmin,
                    isPI,
                    isCoordinator,
                    isDataAnalyst,
                    isMonitor,
                    isDataCoordinator,
                    isResearchAssistant
                }
            });
        }
    }, [normalizedRole, selectedTrial, trial?.trial_id]); // Simplified dependencies

    if (contextLoading || loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                <p>Error loading dashboard: {error}</p>
            </div>
        );
    }

    // Key based on selected trial to force re-render when trial/role changes
    // Use normalized role string to ensure key changes when role changes
    // Include both trial ID and role to ensure re-render on any change
    const dashboardKey = selectedTrial && selectedTrial.trial 
        ? `trial-${selectedTrial.trial.id}-role-${normalizedRole}` 
        : 'no-trial';

    // Early returns - MUST be after all hooks
    if (!selectedTrial) {
    return (
        <div className="space-y-6">
            <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-teal-600 to-emerald-600 rounded-xl flex items-center justify-center shadow-md">
                    <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                </div>
                <div>
                    <h1 className="text-2xl font-bold bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">Clinical Dashboard</h1>
                    <p className="text-xs text-gray-500">MediSecure Clinical Trials</p>
                </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
                <p className="text-gray-600 text-center">Please select a trial from the sidebar to view your dashboard</p>
            </div>
        </div>
        );
    }

    // Use selectedTrial.trial directly to ensure it updates when selectedTrial changes
    const currentTrial = selectedTrial?.trial;

    return (
        <div key={dashboardKey} className="space-y-8 max-w-7xl mx-auto">
            {/* Header */}
            <div key={`header-${selectedTrial?.trial?.id}-${normalizedRole}`} className="bg-white rounded-2xl shadow-lg border border-gray-100 p-4">
                {/* Admin Link - Only show to admins */}
                {isAdmin && (
                    <div className="mb-3 flex justify-end">
                        <a
                            href="/clinical/admin"
                            className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-teal-600 to-emerald-600 text-white rounded-lg hover:from-teal-700 hover:to-emerald-700 transition-colors"
                        >
                            <span className="mr-2">⚙️</span>
                            Admin Panel
                        </a>
                    </div>
                )}
                <div>
                    <div className="flex items-center space-x-3 mb-2">
                        <div className="w-10 h-10 bg-gradient-to-br from-teal-600 to-emerald-600 rounded-xl flex items-center justify-center shadow-md">
                            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                            </svg>
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">Clinical Dashboard</h1>
                            <p className="text-xs text-gray-500">MediSecure Clinical Trials</p>
                        </div>
                    </div>
                    <p className="text-gray-600 text-base">
                        {selectedTrial && currentTrial ? (
                            <>
                                Viewing as <span className="font-semibold text-teal-600">{normalizedRole.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())}</span>
                                {' • '}
                                <span className="font-semibold text-gray-900">{currentTrial.trial_id}</span>
                                {currentTrial.location && (
                                    <>
                                        {' • '}
                                        <span className="text-gray-500">{currentTrial.location}</span>
                                    </>
                                )}
                            </>
                        ) : (
                            'Manage clinical trials and patient data securely'
                        )}
                    </p>
                </div>
                </div>

            {/* Dashboard Content */}
            <>
            {/* Main Content: Total Subjects and Case IDs */}
            <div key={`subjects-${selectedTrial?.trial?.id}`} className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
                <div className="mb-6">
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Subjects Overview</h2>
                    <p className="text-gray-600">
                        Total subjects enrolled in {currentTrial?.trial_id || 'selected trial'}
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Total Subjects Card */}
                    <div className="lg:col-span-1">
                        <div className="bg-gradient-to-br from-teal-50 to-emerald-50 rounded-xl border border-teal-200 p-6">
                            <div className="flex items-center justify-between mb-4">
                                <div className="w-12 h-12 bg-gradient-to-br from-teal-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-md">
                                    <span className="text-white text-2xl">👥</span>
                </div>
            </div>
                            <h3 className="text-sm font-semibold text-teal-900 mb-1">Total Subjects</h3>
                            <p className="text-4xl font-bold text-teal-600 mb-2">{totalSubjects}</p>
                            <p className="text-xs text-teal-700">Enrolled in trial</p>
                        </div>
                    </div>
                    
                    {/* Case IDs List */}
                    <div className="lg:col-span-2">
                        <div className="bg-gray-50 rounded-xl border border-gray-200 p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-sm font-semibold text-gray-900">Case IDs</h3>
                                {loading && (
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                                )}
                            </div>
                            {subjects.length > 0 ? (
                                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-96 overflow-y-auto">
                                    {subjects.map((subject) => (
                                        <div
                                            key={`subject-${subject.id}-${selectedTrial?.trial?.id}`}
                                            className="bg-white rounded-lg border border-gray-200 p-3 hover:border-teal-300 hover:shadow-md transition-all duration-200"
                                        >
                                            <p className="text-sm font-semibold text-gray-900">{subject.case_id}</p>
                                            {subject.subject_id && (
                                                <p className="text-xs text-gray-500 mt-1">Subject: {subject.subject_id}</p>
                                            )}
                                            <p className="text-xs text-gray-400 mt-1 capitalize">{subject.status}</p>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-8">
                                    <p className="text-gray-500">No subjects enrolled yet</p>
                                    <p className="text-sm text-gray-400 mt-2">Subjects will appear here once enrolled</p>
                                </div>
                            )}
                    </div>
                    </div>
                </div>
            </div>

            {/* Role-based Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Admin View - All Trials */}
                {isAdmin && (
                    <>
                        <div className="bg-gradient-to-br from-teal-50 to-emerald-50 rounded-2xl shadow-lg border border-teal-200 p-6 hover:shadow-xl transition-shadow duration-300">
                            <div className="flex items-center justify-between mb-4">
                                <div className="w-12 h-12 bg-gradient-to-br from-teal-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-md">
                                    <span className="text-white text-2xl">📊</span>
                                </div>
                            </div>
                            <h3 className="text-sm font-semibold text-teal-900 mb-1">Total Trials</h3>
                            <p className="text-4xl font-bold text-teal-600 mb-2">{stats.totalTrials}</p>
                            <p className="text-xs text-teal-700">All trials in system</p>
                        </div>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Active Trials</h3>
                            <p className="text-3xl font-bold text-green-600">{stats.activeTrials}</p>
                            <p className="text-sm text-gray-500">Currently active</p>
                        </div>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Total Users</h3>
                            <p className="text-3xl font-bold text-purple-600">{userTrials.length}</p>
                            <p className="text-sm text-gray-500">Users in system</p>
                        </div>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Compliance</h3>
                            <p className="text-3xl font-bold text-indigo-600">98%</p>
                            <p className="text-sm text-gray-500">HIPAA compliance</p>
                        </div>
                    </>
                )}

                {/* Principal Investigator View */}
                {isPI && (
                    <>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">My Trials</h3>
                            <p className="text-3xl font-bold text-teal-600">{stats.myTrials}</p>
                            <p className="text-sm text-gray-500">Trials I manage</p>
                        </div>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Active Trials</h3>
                            <p className="text-3xl font-bold text-green-600">{stats.activeTrials}</p>
                            <p className="text-sm text-gray-500">Currently active</p>
                        </div>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Current Trial</h3>
                            <p className="text-lg font-bold text-purple-600 truncate">{currentTrial?.trial_id || 'N/A'}</p>
                            <p className="text-sm text-gray-500">{currentTrial?.status || 'N/A'}</p>
                        </div>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Location</h3>
                            <p className="text-sm font-medium text-gray-600 truncate">{currentTrial?.location || 'N/A'}</p>
                            <p className="text-sm text-gray-500">Trial site</p>
                        </div>
                    </>
                )}

                {/* Clinical Coordinator View */}
                {isCoordinator && (
                    <>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Coordinated Trials</h3>
                            <p className="text-3xl font-bold text-teal-600">{stats.myTrials}</p>
                            <p className="text-sm text-gray-500">Trials I coordinate</p>
                        </div>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Active Trials</h3>
                            <p className="text-3xl font-bold text-green-600">{stats.activeTrials}</p>
                            <p className="text-sm text-gray-500">Currently active</p>
                        </div>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Current Trial</h3>
                            <p className="text-lg font-bold text-purple-600 truncate">{currentTrial?.trial_id || 'N/A'}</p>
                            <p className="text-sm text-gray-500">{currentTrial?.status || 'N/A'}</p>
                        </div>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Location</h3>
                            <p className="text-sm font-medium text-gray-600 truncate">{currentTrial?.location || 'N/A'}</p>
                            <p className="text-sm text-gray-500">Trial site</p>
                        </div>
                    </>
                )}

                {/* Data Analyst View - Read Only */}
                {isDataAnalyst && (
                    <>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Available Trials</h3>
                            <p className="text-3xl font-bold text-teal-600">{stats.totalTrials}</p>
                            <p className="text-sm text-gray-500">Trials for analysis</p>
                        </div>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Current Trial</h3>
                            <p className="text-lg font-bold text-purple-600 truncate">{currentTrial?.trial_id || 'N/A'}</p>
                            <p className="text-sm text-gray-500">{currentTrial?.status || 'N/A'}</p>
                        </div>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Location</h3>
                            <p className="text-sm font-medium text-gray-600 truncate">{currentTrial?.location || 'N/A'}</p>
                            <p className="text-sm text-gray-500">Trial site</p>
                        </div>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Access Level</h3>
                            <p className="text-3xl font-bold text-yellow-600">Read</p>
                            <p className="text-sm text-gray-500">Read-only access</p>
                        </div>
                    </>
                )}

                {/* Monitor View */}
                {isMonitor && (
                    <>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Monitored Trials</h3>
                            <p className="text-3xl font-bold text-teal-600">{stats.myTrials}</p>
                            <p className="text-sm text-gray-500">Trials I monitor</p>
                        </div>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Compliance</h3>
                            <p className="text-3xl font-bold text-green-600">98%</p>
                            <p className="text-sm text-gray-500">Overall compliance</p>
                        </div>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Current Trial</h3>
                            <p className="text-lg font-bold text-purple-600 truncate">{currentTrial?.trial_id || 'N/A'}</p>
                            <p className="text-sm text-gray-500">{currentTrial?.status || 'N/A'}</p>
                        </div>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Location</h3>
                            <p className="text-sm font-medium text-gray-600 truncate">{currentTrial?.location || 'N/A'}</p>
                            <p className="text-sm text-gray-500">Trial site</p>
                        </div>
                    </>
                )}

                {/* Data Coordinator View */}
                {isDataCoordinator && (
                    <>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Data Trials</h3>
                            <p className="text-3xl font-bold text-teal-600">{stats.myTrials}</p>
                            <p className="text-sm text-gray-500">Trials I coordinate data for</p>
                        </div>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Active Trials</h3>
                            <p className="text-3xl font-bold text-green-600">{stats.activeTrials}</p>
                            <p className="text-sm text-gray-500">Currently active</p>
                        </div>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Current Trial</h3>
                            <p className="text-lg font-bold text-purple-600 truncate">{currentTrial?.trial_id || 'N/A'}</p>
                            <p className="text-sm text-gray-500">{currentTrial?.status || 'N/A'}</p>
                        </div>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Location</h3>
                            <p className="text-sm font-medium text-gray-600 truncate">{currentTrial?.location || 'N/A'}</p>
                            <p className="text-sm text-gray-500">Trial site</p>
                        </div>
                    </>
                )}

                {/* Research Assistant View */}
                {isResearchAssistant && (
                    <>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Assigned Trials</h3>
                            <p className="text-3xl font-bold text-teal-600">{stats.myTrials}</p>
                            <p className="text-sm text-gray-500">Trials I assist with</p>
                        </div>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Active Trials</h3>
                            <p className="text-3xl font-bold text-green-600">{stats.activeTrials}</p>
                            <p className="text-sm text-gray-500">Currently active</p>
                        </div>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Current Trial</h3>
                            <p className="text-lg font-bold text-purple-600 truncate">{currentTrial?.trial_id || 'N/A'}</p>
                            <p className="text-sm text-gray-500">{currentTrial?.status || 'N/A'}</p>
                        </div>
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Location</h3>
                            <p className="text-sm font-medium text-gray-600 truncate">{currentTrial?.location || 'N/A'}</p>
                            <p className="text-sm text-gray-500">Trial site</p>
                        </div>
                    </>
                )}
            </div>

            {/* Trial Details Card */}
            {selectedTrial && selectedTrial.trial && (
                <div key={`trial-details-${selectedTrial.trial.id}-${selectedTrial.role}`} className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
                    <h2 className="text-2xl font-bold text-gray-900 mb-6">Current Trial Details</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="text-sm font-medium text-gray-500">Trial ID</label>
                            <p className="text-base text-gray-900">{selectedTrial.trial.trial_id}</p>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-gray-500">Status</label>
                            <p className="text-base text-gray-900 capitalize">{selectedTrial.trial.status}</p>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-gray-500">Title</label>
                            <p className="text-base text-gray-900">{selectedTrial.trial.title}</p>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-gray-500">Location</label>
                            <p className="text-base text-gray-900">{selectedTrial.trial.location}</p>
                        </div>
                        {selectedTrial.trial.protocol_number && (
                            <div>
                                <label className="text-sm font-medium text-gray-500">Protocol Number</label>
                                <p className="text-base text-gray-900">{selectedTrial.trial.protocol_number}</p>
                            </div>
                        )}
                        {selectedTrial.trial.nct_number && (
                            <div>
                                <label className="text-sm font-medium text-gray-500">NCT Number</label>
                                <p className="text-base text-gray-900">{selectedTrial.trial.nct_number}</p>
                            </div>
                        )}
                        {selectedTrial.trial.start_date && (
                            <div>
                                <label className="text-sm font-medium text-gray-500">Start Date</label>
                                <p className="text-base text-gray-900">{new Date(selectedTrial.trial.start_date).toLocaleDateString()}</p>
                            </div>
                        )}
                        {selectedTrial.trial.end_date && (
                            <div>
                                <label className="text-sm font-medium text-gray-500">End Date</label>
                                <p className="text-base text-gray-900">{new Date(selectedTrial.trial.end_date).toLocaleDateString()}</p>
                            </div>
                        )}
                        {selectedTrial.trial.description && (
                            <div className="md:col-span-2">
                                <label className="text-sm font-medium text-gray-500">Description</label>
                                <p className="text-base text-gray-900">{selectedTrial.trial.description}</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
            </>
        </div>
    );
}

export default ClinicalDashboard;
