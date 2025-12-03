import { lazy, Suspense, useMemo } from 'react'

/**
 * Dynamically loads plugin providers using Vite's glob import
 * Auto-discovers providers from:
 * - @plugins/{pluginName}/frontend/providers/*.jsx
 * - @plugins/{pluginName}/frontend/components/*Provider*.jsx
 */
// Auto-discover plugin providers from plugin folders
// Try alias first, then relative path as fallback
const pluginProviderModulesAlias = import.meta.glob([
    '@plugins/*/frontend/providers/*.jsx',
    '@plugins/*/frontend/components/*Provider*.jsx'
], {
    eager: false,
    import: 'default'
})

// Fallback: relative path from current file location
const pluginProviderModulesRel = import.meta.glob([
    '../../../../plugins/*/frontend/providers/*.jsx',
    '../../../../plugins/*/frontend/components/*Provider*.jsx'
], {
    eager: false,
    import: 'default'
})

// Use whichever one found modules (prefer alias)
const pluginProviderModules = Object.keys(pluginProviderModulesAlias).length > 0 
    ? pluginProviderModulesAlias 
    : pluginProviderModulesRel

// Debug log to see what was discovered (only in development)
if (import.meta.env.DEV) {
    console.log('📦 Plugin provider discovery:', {
        totalModules: Object.keys(pluginProviderModules).length,
        aliasFound: Object.keys(pluginProviderModulesAlias).length,
        relativeFound: Object.keys(pluginProviderModulesRel).length,
        modulePaths: Object.keys(pluginProviderModules).slice(0, 5)
    })
}

// Build provider map from discovered modules
const pluginProviderMap = {}
for (const [path, importFn] of Object.entries(pluginProviderModules)) {
    // Match both alias and relative paths
    const match = path.match(/(?:@plugins\/|.*\/plugins\/)([^/]+)\/.+\.jsx$/)
    if (match) {
        const [, pluginName] = match
        if (!pluginProviderMap[pluginName]) {
            pluginProviderMap[pluginName] = lazy(() => 
                importFn()
                    .then(module => {
                        console.log(`✅ Provider for ${pluginName} imported:`, module);
                        // Ensure we return { default: Provider }
                        const Provider = module.default || module;
                        if (!Provider || typeof Provider !== 'function') {
                            console.warn(`⚠️ ${pluginName} provider missing valid export:`, module);
                            throw new Error(`${pluginName} provider does not have a valid default export`);
                        }
                        return { default: Provider };
                    })
                    .catch((error) => {
                        console.error(`❌ Failed to load provider for ${pluginName}:`, error);
                        // Return a no-op provider instead of breaking
                        return Promise.resolve({ default: ({ children }) => children });
                    })
            )
        }
    }
}

// Debug: Log discovered providers (only in development)
if (import.meta.env.DEV) {
    console.log('📦 Discovered providers:', Object.keys(pluginProviderMap))
}

export function PluginProviderLoader({ plugins = [], children }) {
    // Get providers for all loaded plugins
    const providers = useMemo(() => {
        console.log('🔍 PluginProviderLoader:', {
            requestedPlugins: plugins.map(p => p.name),
            discoveredProviders: Object.keys(pluginProviderMap),
            availablePlugins: Object.keys(pluginProviderMap)
        })
        
        return plugins
            .map(plugin => {
                const Provider = pluginProviderMap[plugin.name]
                if (Provider) {
                    console.log(`✅ Provider found for ${plugin.name}`)
                } else {
                    console.warn(`⚠️ No provider found for ${plugin.name}`)
                }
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

