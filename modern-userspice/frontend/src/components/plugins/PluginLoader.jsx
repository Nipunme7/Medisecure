import React, { lazy, Suspense } from 'react'

/**
 * Component loader for plugins
 * Dynamically imports plugin components using Vite's import.meta.glob
 * 
 * This automatically discovers all plugin components without manual mapping!
 * Plugins should follow this structure:
 * @plugins/{pluginName}/frontend/components/{ComponentName}.jsx
 * 
 * NOTE: Providers should be at the App level, not here.
 * Wrapping components in providers here creates separate context instances.
 */

// Auto-discover all plugin components using Vite's glob import
// Try alias first (works in Sidebar.jsx), then relative path as fallback
const pluginComponentModulesAlias = import.meta.glob('@plugins/*/frontend/components/*.jsx', { 
    eager: false,
    import: 'default'
})

// Fallback: relative path from current file location
// From frontend/src/components/plugins/ -> ../../../../plugins/
const pluginComponentModulesRel = import.meta.glob('../../../../plugins/*/frontend/components/*.jsx', { 
    eager: false,
    import: 'default'
})

// Use whichever one found modules (prefer alias)
const pluginComponentModules = Object.keys(pluginComponentModulesAlias).length > 0 
    ? pluginComponentModulesAlias 
    : pluginComponentModulesRel

// Debug log to see what was discovered
console.log('📦 Plugin component discovery:', {
    totalModules: Object.keys(pluginComponentModules).length,
    aliasFound: Object.keys(pluginComponentModulesAlias).length,
    relativeFound: Object.keys(pluginComponentModulesRel).length,
    modulePaths: Object.keys(pluginComponentModules).slice(0, 5)
})

// Build component map from discovered modules
// Format: { pluginName: { ComponentName: lazy(...) } }
const pluginComponentMap = {}

// Temporary fallback: manual mapping for clinical plugin if glob doesn't work
// This ensures the plugin works even if glob discovery fails
// React.lazy() requires a function that returns a Promise resolving to { default: Component }
const clinicalLayoutFallback = lazy(() => {
    // Try with explicit .jsx extension first, then without
    return import('@plugins/clinical/frontend/components/ClinicalLayout.jsx')
        .catch(() => import('@plugins/clinical/frontend/components/ClinicalLayout'))
        .then(module => {
            console.log('✅ ClinicalLayout imported:', module);
            // Check all possible export formats
            if (!module) {
                console.error('❌ ClinicalLayout module is null/undefined');
                throw new Error('ClinicalLayout module is null/undefined');
            }
            // Try default export first, then named export, then the module itself
            const Component = module.default || module.ClinicalLayout || module;
            if (!Component || typeof Component !== 'function') {
                console.error('❌ ClinicalLayout module:', module);
                console.error('❌ Component type:', typeof Component);
                throw new Error('ClinicalLayout not exported as default');
            }
            // Ensure we return { default: Component }
            return { default: Component };
        })
        .catch((error) => {
            console.error('❌ Failed to load ClinicalLayout:', error);
            // Return a valid component instead of undefined
            return Promise.resolve({ 
                default: () => (
                    <div className="p-6">
                        <h1 className="text-2xl font-bold text-gray-900 mb-4">Clinical Plugin</h1>
                        <p className="text-gray-600">ClinicalLayout component not found.</p>
                        <p className="text-sm text-red-600 mt-2">Error: {error.message}</p>
                    </div>
                )
            });
        });
})

const clinicalDashboardFallback = lazy(() => {
    return import('@plugins/clinical/frontend/components/ClinicalDashboard.jsx')
        .catch(() => import('@plugins/clinical/frontend/components/ClinicalDashboard'))
        .then(module => {
            console.log('✅ ClinicalDashboard imported:', module);
            // Check all possible export formats
            if (!module) {
                console.error('❌ ClinicalDashboard module is null/undefined');
                throw new Error('ClinicalDashboard module is null/undefined');
            }
            // Try default export first, then named export, then the module itself
            const Component = module.default || module.ClinicalDashboard || module;
            if (!Component || typeof Component !== 'function') {
                console.error('❌ ClinicalDashboard module:', module);
                console.error('❌ Component type:', typeof Component);
                throw new Error('ClinicalDashboard not exported as default');
            }
            // Ensure we return { default: Component }
            return { default: Component };
        })
        .catch((error) => {
            console.error('❌ Failed to load ClinicalDashboard:', error);
            return Promise.resolve({ 
                default: () => (
                    <div className="p-6">
                        <h1 className="text-2xl font-bold text-gray-900 mb-4">Clinical Plugin</h1>
                        <p className="text-gray-600">ClinicalDashboard component not found.</p>
                        <p className="text-sm text-red-600 mt-2">Error: {error.message}</p>
                    </div>
                )
            });
        });
})

// Always add clinical fallback to ensure it's available
// This ensures the plugin works even if glob discovery fails
if (!pluginComponentMap['clinical']) {
    pluginComponentMap['clinical'] = {};
}
// Only add if not already present (don't override if glob found it)
if (!pluginComponentMap['clinical']['Layout']) {
    pluginComponentMap['clinical']['Layout'] = clinicalLayoutFallback;
}
if (!pluginComponentMap['clinical']['Dashboard']) {
    pluginComponentMap['clinical']['Dashboard'] = clinicalDashboardFallback;
}

for (const [path, importFn] of Object.entries(pluginComponentModules)) {
    // Extract plugin name and component name from path
    // Handle relative paths like: ../../../../plugins/clinical/frontend/components/ClinicalDashboard.jsx
    // Or alias paths like: @plugins/clinical/frontend/components/ClinicalDashboard.jsx
    const match = path.match(/(?:@plugins\/|.*\/plugins\/)([^/]+)\/frontend\/components\/([^/]+)\.jsx$/)
    if (match) {
        const [, pluginName, componentFileName] = match
        // Convert filename to component name (e.g., ClinicalDashboard.jsx -> Dashboard)
        // Try to infer component name or use the filename
        const componentName = componentFileName
            .replace(/^(Clinical|Plugin)/, '') // Remove common prefixes
            .replace(/([A-Z])/g, ' $1') // Add spaces before capitals
            .trim()
            .replace(/\s+/g, '') // Remove spaces
            || componentFileName
        
        // Normalize component names - prefer Layout over Dashboard if both exist
        let normalizedComponentName = componentFileName
        if (componentFileName.includes('Layout')) {
            normalizedComponentName = 'Layout'
        } else if (componentFileName.includes('Dashboard')) {
            normalizedComponentName = 'Dashboard'
        } else {
            normalizedComponentName = componentFileName
        }
        
        if (!pluginComponentMap[pluginName]) {
            pluginComponentMap[pluginName] = {}
        }
        
        pluginComponentMap[pluginName][normalizedComponentName] = lazy(() => {
            // importFn is already a function that returns a promise
            return importFn()
                .then(module => {
                    console.log(`✅ ${pluginName}.${normalizedComponentName} imported:`, module);
                    // Check all possible export formats
                    if (!module) {
                        console.error(`❌ ${pluginName}.${normalizedComponentName} module is null/undefined`);
                        throw new Error(`${normalizedComponentName} module is null/undefined`);
                    }
                    // Try default export first, then named export, then the module itself
                    const Component = module.default || module[normalizedComponentName] || module[componentFileName] || module;
                    if (!Component || typeof Component !== 'function') {
                        console.warn(`⚠️ ${pluginName}.${normalizedComponentName} missing valid export:`, module);
                        console.warn(`⚠️ Component:`, Component, `Type:`, typeof Component);
                        throw new Error(`${normalizedComponentName} does not have a valid default export`);
                    }
                    // Always ensure we return { default: Component }
                    return { default: Component };
                })
                .catch((error) => {
                    console.error(`❌ Failed to load ${pluginName}.${normalizedComponentName}:`, error);
                    // Return a fallback component instead of undefined
                    return Promise.resolve({
                        default: () => (
                            <div className="p-6">
                                <h1 className="text-2xl font-bold text-gray-900 mb-4">
                                    {pluginName} Plugin
                                </h1>
                                <p className="text-gray-600">
                                    Component "{normalizedComponentName}" not found.
                                </p>
                                <p className="text-sm text-red-600 mt-2">Error: {error.message}</p>
                            </div>
                        )
                    });
                });
        })
    }
}

export function PluginLoader({ pluginName, componentName = 'Layout' }) {
    // Debug: Log discovered plugins
    console.log('🔍 PluginLoader:', {
        requestedPlugin: pluginName,
        discoveredPlugins: Object.keys(pluginComponentMap),
        allModules: Object.keys(pluginComponentModules).slice(0, 5)
    })
    
    // Get component from auto-discovered map
    // Try Layout first (preferred), then Dashboard, then specified componentName
    const pluginComponents = pluginComponentMap[pluginName]
    
    if (!pluginComponents) {
        return (
            <div className="p-6">
                <h1 className="text-2xl font-bold text-red-600 mb-4">
                    Plugin Not Found
                </h1>
                <p className="text-gray-600">
                    The plugin "{pluginName}" is not installed or not available.
                </p>
                <p className="text-sm text-gray-500 mt-2">
                    Available plugins: {Object.keys(pluginComponentMap).join(', ') || 'none'}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                    Discovered module paths: {Object.keys(pluginComponentModules).slice(0, 5).join(', ') || 'none'}...
                </p>
            </div>
        )
    }

    // Try Layout first (preferred), then Dashboard, then specified componentName
    const Component = pluginComponents['Layout'] || pluginComponents['Dashboard'] || pluginComponents[componentName]

    console.log('🔍 PluginLoader component check:', {
        pluginName,
        componentName,
        hasLayout: !!pluginComponents['Layout'],
        hasDashboard: !!pluginComponents['Dashboard'],
        hasComponent: !!pluginComponents[componentName],
        selectedComponent: Component ? 'found' : 'missing',
        componentType: Component ? typeof Component : 'undefined'
    })

    if (!Component) {
        return (
            <div className="p-6">
                <h1 className="text-2xl font-bold text-red-600 mb-4">
                    Component Not Found
                </h1>
                <p className="text-gray-600">
                    The component "{componentName}" (or Layout/Dashboard) for plugin "{pluginName}" is not available.
                </p>
                <p className="text-sm text-gray-500 mt-2">
                    Available components: {Object.keys(pluginComponents).join(', ') || 'none'}
                </p>
            </div>
        )
    }

    // Validate Component is a valid React component (lazy component)
    if (typeof Component !== 'object' || !Component.$$typeof) {
        console.error('❌ Invalid component type:', Component);
        return (
            <div className="p-6">
                <h1 className="text-2xl font-bold text-red-600 mb-4">
                    Invalid Component
                </h1>
                <p className="text-gray-600">
                    The component for plugin "{pluginName}" is not a valid React component.
                </p>
                <p className="text-sm text-red-500 mt-2">
                    Component type: {typeof Component}
                </p>
            </div>
        )
    }

    // Render component directly - providers are at App level
    // This ensures all components share the same context instance
    return (
        <Suspense
            fallback={
                <div className="min-h-screen flex items-center justify-center bg-gray-50">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                        <p className="text-gray-600">Loading {pluginName} plugin...</p>
                    </div>
                </div>
            }
        >
            <ErrorBoundary pluginName={pluginName}>
                <Component />
            </ErrorBoundary>
        </Suspense>
    )
}

// Error boundary for plugin components
class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error(`❌ Error in ${this.props.pluginName} plugin:`, error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen flex items-center justify-center bg-gray-50 p-8">
                    <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-6">
                        <h1 className="text-2xl font-bold text-red-600 mb-4">
                            Plugin Error
                        </h1>
                        <p className="text-gray-600 mb-4">
                            An error occurred in the {this.props.pluginName} plugin.
                        </p>
                        <details className="text-sm text-gray-500">
                            <summary className="cursor-pointer mb-2">Error details</summary>
                            <pre className="bg-gray-100 p-2 rounded overflow-auto text-xs">
                                {this.state.error?.toString()}
                            </pre>
                        </details>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

