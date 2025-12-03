/**
 * Clinical Trial Context for managing selected trial/role state
 * Plugin-aware context that works independently of main app
 * 
 * This context is part of the clinical plugin and should be removed
 * if the plugin is removed.
 */

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
// Import from main app using relative path
import apiService from '../../../../frontend/src/services/api';

const ClinicalTrialContext = createContext();

export const useClinicalTrial = () => {
    const context = useContext(ClinicalTrialContext);
    if (!context) {
        throw new Error('useClinicalTrial must be used within a ClinicalTrialProvider');
    }
    return context;
};

export const ClinicalTrialProvider = ({ children }) => {
    const [userTrials, setUserTrials] = useState([]);
    const [selectedTrial, setSelectedTrial] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Load user's trials on mount
    useEffect(() => {
        loadUserTrials();
    }, []);

    // Load selected trial from localStorage on mount
    useEffect(() => {
        const saved = localStorage.getItem('clinical_selected_trial');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                // Verify the trial is still in user's trials
                if (userTrials.length > 0) {
                    const found = userTrials.find(
                        ut => ut.trial.id === parsed.trialId && ut.role === parsed.role
                    );
                    if (found) {
                        setSelectedTrial(found);
                    }
                }
            } catch (e) {
                console.error('Failed to parse saved trial:', e);
            }
        }
    }, [userTrials]);

    // Auto-select first trial if none selected and trials available
    useEffect(() => {
        if (!selectedTrial && userTrials.length > 0) {
            const saved = localStorage.getItem('clinical_selected_trial');
            if (!saved) {
                setSelectedTrial(userTrials[0]);
                localStorage.setItem('clinical_selected_trial', JSON.stringify({
                    trialId: userTrials[0].trial.id,
                    role: userTrials[0].role
                }));
            }
        }
    }, [userTrials, selectedTrial]);

    const loadUserTrials = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            const response = await apiService.get('/plugins/clinical/user-trials');
            setUserTrials(response.trials || []);
            
            // If no trial is selected, select the first one
            setSelectedTrial(prev => {
                if (!prev && response.trials && response.trials.length > 0) {
                    return response.trials[0];
                }
                return prev;
            });
        } catch (err) {
            console.error('Failed to load user trials:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    const selectTrial = useCallback((userTrial) => {
        console.log('🎯 selectTrial called:', {
            trialId: userTrial.trial.id,
            trialIdentifier: userTrial.trial.trial_id,
            role: userTrial.role,
            currentSelectedTrialId: selectedTrial?.trial?.id,
            currentSelectedRole: selectedTrial?.role
        });
        
        // Check if this is actually a different trial
        const isDifferentTrial = !selectedTrial || 
            selectedTrial.trial?.id !== userTrial.trial.id ||
            selectedTrial.role !== userTrial.role;
        
        if (!isDifferentTrial) {
            console.log('⏭️ Same trial selected, skipping update');
            return;
        }
        
        // Create a new object reference to ensure React detects the change
        // Deep clone to ensure completely new reference
        const newTrial = JSON.parse(JSON.stringify(userTrial));
        console.log('🎯 Setting new selectedTrial state:', {
            newTrialId: newTrial.trial.id,
            newTrialIdentifier: newTrial.trial.trial_id,
            newRole: newTrial.role,
            isDifferentTrial
        });
        
        // Force state update with a completely new object
        setSelectedTrial(newTrial);
        localStorage.setItem('clinical_selected_trial', JSON.stringify({
            trialId: userTrial.trial.id,
            role: userTrial.role
        }));
    }, [selectedTrial]);

    // Memoize context value to prevent unnecessary re-renders, but allow updates when state changes
    // Use a serialized key to detect when selectedTrial actually changes
    const selectedTrialId = selectedTrial?.trial?.id;
    const selectedTrialRole = selectedTrial?.role;
    
    const value = useMemo(() => {
        console.log('📦 Creating new context value:', {
            selectedTrialId,
            selectedTrialRole,
            userTrialsCount: userTrials.length
        });
        return {
            userTrials,
            selectedTrial,
            selectTrial,
            loading,
            error,
            reloadTrials: loadUserTrials,
        };
    }, [userTrials, selectedTrial, selectedTrialId, selectedTrialRole, loading, error, selectTrial, loadUserTrials]);

    // Debug: Log when context value changes
    useEffect(() => {
        console.log('📦 ClinicalTrialContext value updated:', {
            selectedTrialId: selectedTrial?.trial?.id,
            selectedTrialIdentifier: selectedTrial?.trial?.trial_id,
            selectedTrialRole: selectedTrial?.role,
            userTrialsCount: userTrials.length,
            selectedTrialObject: selectedTrial
        });
    }, [selectedTrial, selectedTrialId, selectedTrialRole, userTrials]);

    return (
        <ClinicalTrialContext.Provider value={value}>
            {children}
        </ClinicalTrialContext.Provider>
    );
};

