import { lazy, Suspense, useMemo } from 'react'

/**
 * Dynamically loads plugin providers using Vite's glob import
 * Auto-discovers providers from:
 * - @plugins/{pluginName}/frontend/providers/*.jsx
 * - @plugins/{pluginName}/frontend/components/*Provider*.jsx
 * - Main app contexts (for plugins that need shared contexts)
 */
// Auto-discover plugin providers
const pluginProviderModules = import.meta.glob([
    '@plugins/*/frontend/providers/*.jsx',
    '@plugins/*/frontend/components/*Provider*.jsx'
], {
    eager: false,
    import: 'default'
})

// Also include main app contexts for plugins that need them
// (This is a special case for plugins like clinical that use shared contexts)
const mainAppProviders = {
    clinical: lazy(() => 
        import('../../contexts/ClinicalTrialContext')
        .then(module => ({ default: module.ClinicalTrialProvider }))
        .catch(() => ({ default: ({ children }) => children }))
    )
}

// Build provider map from discovered modules
const pluginProviderMap = { ...mainAppProviders }
for (const [path, importFn] of Object.entries(pluginProviderModules)) {
    const match = path.match(/@plugins\/([^/]+)\/.+\.jsx$/)
    if (match) {
        const [, pluginName] = match
        if (!pluginProviderMap[pluginName]) {
            pluginProviderMap[pluginName] = lazy(() => 
                importFn().catch(() => ({ default: ({ children }) => children }))
            )
        }
    }
}

export function PluginProviderLoader({ plugins = [], children }) {
    // Get providers for all loaded plugins
    const providers = useMemo(() => {
        return plugins
            .map(plugin => {
                const Provider = pluginProviderMap[plugin.name]
                return Provider ? { Provider, name: plugin.name } : null
            })
            .filter(Boolean)
    }, [plugins])

    // Nest all providers
    if (providers.length === 0) {
        return <>{children}</>
    }

    let wrappedChildren = children
    providers.reverse().forEach(({ Provider, name }) => {
        wrappedChildren = (
            <Suspense fallback={<>{wrappedChildren}</>}>
                <Provider>
                    {wrappedChildren}
                </Provider>
            </Suspense>
        )
    })

    return wrappedChildren
}

