/**
 * Clinical Plugin Sidebar Component
 * Complete sidebar for clinical plugin with trial/role selector
 */

import React, { useState } from 'react';
import TrialRoleSelector from './TrialRoleSelector';

function ClinicalSidebar({ onCollapseChange }) {
    const [isCollapsed, setIsCollapsed] = useState(false);
    
    const handleCollapse = () => {
        const newState = !isCollapsed;
        setIsCollapsed(newState);
        if (onCollapseChange) {
            onCollapseChange(newState);
        }
    };

    return (
        <div className={`fixed left-0 top-0 bg-white shadow-xl border-r border-gray-200 transition-all duration-300 flex flex-col h-screen ${isCollapsed ? 'w-20' : 'w-72'} z-10`}>
            {/* Logo/Brand Section */}
            <div className="p-6 border-b border-gray-200 flex-shrink-0">
                <div className="flex items-center justify-between">
                    {!isCollapsed ? (
                        <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-teal-600 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg">
                                <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                </svg>
                            </div>
                            <div>
                                <h1 className="text-gray-900 font-bold text-lg bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">MediSecure</h1>
                                <p className="text-gray-500 text-xs">Clinical Trials</p>
                            </div>
                        </div>
                    ) : (
                        <div className="w-10 h-10 bg-gradient-to-br from-teal-600 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg mx-auto">
                            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                            </svg>
                        </div>
                    )}
                    <button
                        onClick={handleCollapse}
                        className="p-2 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-all duration-200"
                    >
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            {isCollapsed ? (
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            ) : (
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            )}
                        </svg>
                    </button>
                </div>
            </div>

            {/* Clinical Plugin Content - Trial Role Selector */}
            <nav className="flex-1 px-4 py-6 overflow-y-auto sidebar-scroll min-h-0">
                <TrialRoleSelector collapsed={isCollapsed} />
            </nav>
        </div>
    );
}

export default ClinicalSidebar;

