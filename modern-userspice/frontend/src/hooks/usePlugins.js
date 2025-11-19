import { useState, useEffect } from 'react'

/**
 * Custom hook to fetch and manage plugin metadata
 */
export function usePlugins() {
    const [plugins, setPlugins] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    useEffect(() => {
        loadPlugins()
    }, [])

    const loadPlugins = async () => {
        try {
            setLoading(true)
            setError(null)

            // Get auth token
            const token = localStorage.getItem('access_token')
            const headers = {
                'Content-Type': 'application/json',
            }
            if (token) {
                headers['Authorization'] = `Bearer ${token}`
            }

            const response = await fetch('/api/v1/plugins/', { headers })

            if (!response.ok) {
                throw new Error(`Failed to load plugins: ${response.statusText}`)
            }

            const data = await response.json()
            setPlugins(data || [])
        } catch (err) {
            console.error('Failed to load plugins:', err)
            setError(err.message)
            // Don't break the app if plugins fail to load
            setPlugins([])
        } finally {
            setLoading(false)
        }
    }

    return {
        plugins,
        loading,
        error,
        reload: loadPlugins
    }
}

