import React, { lazy, Suspense, useRef, useEffect } from 'react'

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

// Debug log to see what was discovered (only log once during development)
if (import.meta.env.DEV) {
    console.log('📦 Plugin component discovery:', {
        totalModules: Object.keys(pluginComponentModules).length,
        aliasFound: Object.keys(pluginComponentModulesAlias).length,
        relativeFound: Object.keys(pluginComponentModulesRel).length,
        modulePaths: Object.keys(pluginComponentModules).slice(0, 5)
    })
}

// Build component map from discovered modules
// Format: { pluginName: { ComponentName: lazy(...) } }
const pluginComponentMap = {}

// Auto-discover and map all plugin components dynamically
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

        // Normalize component names - map common patterns to standard names
        let normalizedComponentName = componentFileName
        if (componentFileName.includes('Layout')) {
            normalizedComponentName = 'Layout'
        } else if (componentFileName.includes('Dashboard')) {
            normalizedComponentName = 'Dashboard'
        } else if (componentFileName.includes('AdminPage') || componentFileName.includes('Admin')) {
            normalizedComponentName = 'AdminPage'
        } else {
            // Remove common prefixes (Clinical, Plugin) and normalize
            normalizedComponentName = componentFileName
                .replace(/^(Clinical|Plugin)/, '') // Remove prefixes
                .replace(/([A-Z])/g, ' $1') // Add spaces
                .trim()
                .replace(/\s+/g, '') // Remove spaces
                || componentFileName
        }

        if (!pluginComponentMap[pluginName]) {
            pluginComponentMap[pluginName] = {}
        }

        pluginComponentMap[pluginName][normalizedComponentName] = lazy(() => {
            console.log(`🔄 Attempting to load ${pluginName}.${normalizedComponentName} from:`, path);
            // importFn is already a function that returns a promise
            return importFn()
                .then(module => {
                    console.log(`✅ ${pluginName}.${normalizedComponentName} imported successfully:`, module);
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
                    console.log(`✅ ${pluginName}.${normalizedComponentName} component ready`);
                    // Always ensure we return { default: Component }
                    return { default: Component };
                })
                .catch((error) => {
                    console.error(`❌ Failed to load ${pluginName}.${normalizedComponentName} from ${path}:`, error);
                    console.error(`❌ Error stack:`, error.stack);
                    // Return a fallback component instead of undefined
                    return Promise.resolve({
                        default: () => (
                            <div className="p-6">
                                <h1 className="text-2xl font-bold text-gray-900 mb-4">
                                    {pluginName} Plugin
                                </h1>
                                <p className="text-gray-600">
                                    Component "{normalizedComponentName}" failed to load.
                                </p>
                                <p className="text-sm text-red-600 mt-2">Error: {error.message}</p>
                                <p className="text-xs text-gray-400 mt-1">Path: {path}</p>
                            </div>
                        )
                    });
                });
        })
    }
}

// Wrapper component to catch import/load errors
function ComponentWrapper({ Component, pluginName, componentName }) {
    React.useEffect(() => {
        console.log(`🔍 Attempting to render ${pluginName}.${componentName}`)
        // Check if Component is a lazy component
        if (Component && Component._payload && Component._payload._status) {
            console.log(`📦 Lazy component status:`, Component._payload._status)
        }
    }, [Component, pluginName, componentName])

    try {
        return <Component />
    } catch (error) {
        console.error(`❌ Error rendering ${pluginName}.${componentName}:`, error)
        throw error
    }
}

export function PluginLoader({ pluginName, componentName = 'Layout' }) {
    // Debug: Log discovered plugins (only in development, and only once per component mount)
    const loggedRef = useRef(false)
    useEffect(() => {
        if (import.meta.env.DEV && !loggedRef.current) {
            console.log('🔍 PluginLoader:', {
                requestedPlugin: pluginName,
                discoveredPlugins: Object.keys(pluginComponentMap),
                componentName
            })
            loggedRef.current = true
        }
    }, [pluginName, componentName])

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

    // Prioritize the requested componentName, then fall back to Layout/Dashboard
    const Component = pluginComponents[componentName] || pluginComponents['Layout'] || pluginComponents['Dashboard']

    // Only log component check in development and only once
    const componentCheckLogged = useRef(false)
    useEffect(() => {
        if (import.meta.env.DEV && !componentCheckLogged.current && Component) {
            console.log('🔍 PluginLoader component check:', {
                pluginName,
                componentName,
                availableComponents: Object.keys(pluginComponents),
                hasLayout: !!pluginComponents['Layout'],
                hasDashboard: !!pluginComponents['Dashboard'],
                hasAdminPage: !!pluginComponents['AdminPage'],
                hasRequestedComponent: !!pluginComponents[componentName],
                selectedComponent: Component ? 'found' : 'missing'
            })
            componentCheckLogged.current = true
        }
    }, [pluginName, componentName, Component, pluginComponents])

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
                        <p className="text-sm text-gray-400 mt-2">Component: {componentName}</p>
                    </div>
                </div>
            }
        >
            <ErrorBoundary pluginName={pluginName}>
                <ComponentWrapper Component={Component} pluginName={pluginName} componentName={componentName} />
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

