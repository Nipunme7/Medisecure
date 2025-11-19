/**
 * Clinical Plugin Layout Component
 * Wraps clinical dashboard with sidebar and navbar
 */

import React from 'react';
import { useAuth } from '../../../../frontend/src/contexts/AuthContext';
import Navbar from '../../../../frontend/src/components/common/Navbar';
import ClinicalSidebar from './ClinicalSidebar';
import ClinicalDashboard from './ClinicalDashboard';

function ClinicalLayout() {
    const { user, loading: authLoading } = useAuth();
    const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);

    // Show loading state while auth initializes
    if (authLoading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading clinical platform...</p>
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
                <Navbar user={user} plugins={[]} />
                <main className="flex-1 p-8 bg-gradient-to-br from-slate-50 via-white to-slate-50">
                    <ClinicalDashboard />
                </main>
            </div>
        </div>
    );
}

export default ClinicalLayout;

