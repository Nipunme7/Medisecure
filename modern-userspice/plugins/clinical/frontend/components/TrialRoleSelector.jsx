/**
 * Trial/Role Selector Dropdown Component
 * Plugin-aware component that can be injected into sidebar
 */

import React, { useState, useEffect } from 'react';
import { useClinicalTrial } from '../../../../frontend/src/contexts/ClinicalTrialContext';

function TrialRoleSelector({ collapsed = false }) {
    const { userTrials, selectedTrial, selectTrial, loading } = useClinicalTrial();
    const [isOpen, setIsOpen] = useState(false);

    // Don't show if user has no trials or only one trial
    if (loading || userTrials.length === 0) {
        return null;
    }

    if (userTrials.length === 1) {
        // Show current trial info but no dropdown
        const trial = userTrials[0];
        return (
            <div>
                {!collapsed && (
                    <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider px-3 mb-3">Current Trial</p>
                )}
                <div className={`px-3 py-3 rounded-xl bg-gray-50 border border-gray-200 ${collapsed ? 'text-center' : ''}`}>
                    <div className={`font-semibold ${collapsed ? 'text-gray-900 text-2xl' : 'text-gray-900 text-sm mb-1'}`}>
                        {collapsed ? '🏥' : trial.trial.trial_id}
                    </div>
                    {!collapsed && (
                        <>
                            <div className="text-xs text-gray-600 truncate mb-1">
                                {trial.trial.title.substring(0, 35)}...
                            </div>
                            <div className="text-xs text-gray-500 truncate mb-2">
                                📍 {trial.trial.location}
                            </div>
                            <div className="inline-flex items-center px-2 py-1 rounded-lg text-xs font-medium bg-emerald-100 text-emerald-700 border border-emerald-300">
                                {trial.role.replace('_', ' ')}
                            </div>
                        </>
                    )}
                </div>
            </div>
        );
    }

    // Show summary card above dropdown if trial is selected
    const showSummary = selectedTrial && !collapsed;

    return (
        <div>
            {/* Summary Card - Above Dropdown */}
            {showSummary && (
                <div className="px-3 mb-4">
                    <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider mb-3">Current Selection</p>
                    <div className="bg-gray-50 rounded-xl border border-gray-200 p-4 space-y-3">
                        <div>
                            <p className="text-gray-500 text-xs uppercase tracking-wider mb-1">Trial</p>
                            <p className="text-gray-900 font-semibold text-sm">{selectedTrial.trial.trial_id}</p>
                        </div>
                        <div className="border-t border-gray-200 pt-3">
                            <p className="text-gray-500 text-xs uppercase tracking-wider mb-1">Site</p>
                            <p className="text-gray-900 font-semibold text-sm truncate">{selectedTrial.trial.location || 'N/A'}</p>
                        </div>
                        <div className="border-t border-gray-200 pt-3">
                            <p className="text-gray-500 text-xs uppercase tracking-wider mb-1">Role</p>
                            <span className={`inline-flex items-center px-2 py-1 rounded-lg text-xs font-medium ${
                                selectedTrial.role === 'PRINCIPAL_INVESTIGATOR' ? 'bg-purple-100 text-purple-700 border border-purple-300' :
                                selectedTrial.role === 'CLINICAL_COORDINATOR' ? 'bg-blue-100 text-blue-700 border border-blue-300' :
                                selectedTrial.role === 'DATA_COORDINATOR' ? 'bg-green-100 text-green-700 border border-green-300' :
                                selectedTrial.role === 'DATA_ANALYST' ? 'bg-yellow-100 text-yellow-700 border border-yellow-300' :
                                selectedTrial.role === 'RESEARCH_ASSISTANT' ? 'bg-pink-100 text-pink-700 border border-pink-300' :
                                selectedTrial.role === 'MONITOR' ? 'bg-indigo-100 text-indigo-700 border border-indigo-300' :
                                'bg-gray-100 text-gray-700 border border-gray-300'
                            }`}>
                                {selectedTrial.role.replace(/_/g, ' ')}
                            </span>
                        </div>
                    </div>
                </div>
            )}
            
            {!collapsed && (
                <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider px-3 mb-3">Select Trial</p>
            )}
            <div className="relative">
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className={`w-full flex items-center ${collapsed ? 'justify-center' : 'justify-between'} px-3 py-3 text-sm font-medium bg-gray-50 border border-gray-200 rounded-xl hover:bg-gray-100 text-gray-900 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50`}
                >
                    {collapsed ? (
                        <span className="text-2xl">🏥</span>
                    ) : (
                        <>
                            <div className="flex-1 text-left min-w-0">
                                <div className="truncate font-semibold text-gray-900">
                                    {selectedTrial?.trial.trial_id || 'Select Trial'}
                                </div>
                                {selectedTrial && (
                                    <div className="text-xs text-gray-500 truncate mt-0.5">
                                        📍 {selectedTrial.trial.location}
                                    </div>
                                )}
                            </div>
                                <svg
                                    className={`ml-2 h-5 w-5 text-gray-400 flex-shrink-0 transition-transform ${isOpen ? 'transform rotate-180' : ''}`}
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                            </>
                        )}
                    </button>

                    {isOpen && !collapsed && (
                        <>
                            <div
                                className="fixed inset-0 z-10"
                                onClick={() => setIsOpen(false)}
                            ></div>
                            <div className="absolute z-20 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-2xl max-h-80 overflow-auto">
                            <div className="py-2">
                                {userTrials.map((userTrial, index) => {
                                    const isSelected = selectedTrial?.trial.id === userTrial.trial.id &&
                                        selectedTrial?.role === userTrial.role;
                                    
                                    return (
                                        <button
                                            key={index}
                                            onClick={() => {
                                                selectTrial(userTrial);
                                                setIsOpen(false);
                                            }}
                                            className={`w-full px-4 py-3 text-left transition-all duration-200 ${
                                                isSelected 
                                                    ? 'bg-gradient-to-r from-emerald-50 to-teal-50 border-l-4 border-emerald-500' 
                                                    : 'hover:bg-gray-50 border-l-4 border-transparent'
                                            }`}
                                        >
                                            <div className="flex items-start justify-between">
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center space-x-2 mb-1">
                                                        <span className="font-semibold text-gray-900 text-sm">
                                                            {userTrial.trial.trial_id}
                                                        </span>
                                                        <span className={`inline-flex items-center px-2 py-0.5 rounded-lg text-xs font-medium ${
                                                            userTrial.role === 'PRINCIPAL_INVESTIGATOR' ? 'bg-purple-100 text-purple-700 border border-purple-300' :
                                                            userTrial.role === 'CLINICAL_COORDINATOR' ? 'bg-blue-100 text-blue-700 border border-blue-300' :
                                                            userTrial.role === 'DATA_COORDINATOR' ? 'bg-green-100 text-green-700 border border-green-300' :
                                                            userTrial.role === 'DATA_ANALYST' ? 'bg-yellow-100 text-yellow-700 border border-yellow-300' :
                                                            userTrial.role === 'RESEARCH_ASSISTANT' ? 'bg-pink-100 text-pink-700 border border-pink-300' :
                                                            userTrial.role === 'MONITOR' ? 'bg-indigo-100 text-indigo-700 border border-indigo-300' :
                                                            'bg-gray-100 text-gray-700 border border-gray-300'
                                                        }`}>
                                                            {userTrial.role.replace('_', ' ')}
                                                        </span>
                                                    </div>
                                                    <div className="text-xs text-gray-700 truncate mb-1">
                                                        {userTrial.trial.title}
                                                    </div>
                                                    <div className="text-xs text-gray-500 truncate mb-1">
                                                        📍 {userTrial.trial.location}
                                                    </div>
                                                    <div className="text-xs text-gray-600">
                                                        Status: <span className="capitalize text-gray-500">{userTrial.trial.status}</span>
                                                    </div>
                                                </div>
                                                {isSelected && (
                                                    <svg className="ml-2 h-5 w-5 text-emerald-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                    </svg>
                                                )}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

export default TrialRoleSelector;

