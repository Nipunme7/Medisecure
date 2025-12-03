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

            // Add timeout to prevent hanging indefinitely
            const controller = new AbortController()
            const timeoutId = setTimeout(() => {
                console.warn('⚠️ Plugin API request timeout after 5 seconds')
                controller.abort()
            }, 5000) // 5 second timeout (reduced from 10)

            const response = await fetch('/api/v1/plugins/', { 
                headers,
                signal: controller.signal 
            })

            clearTimeout(timeoutId)

            if (!response.ok) {
                throw new Error(`Failed to load plugins: ${response.status} ${response.statusText}`)
            }

            const data = await response.json()
            setPlugins(data || [])
        } catch (err) {
            console.error('Failed to load plugins:', err)
            if (err.name === 'AbortError' || err.message.includes('timeout')) {
                console.warn('⚠️ Plugin loading timed out - continuing without plugins')
                setError('Backend not responding - continuing without plugins')
            } else if (err.message.includes('Failed to fetch') || err.message.includes('network')) {
                console.warn('⚠️ Network error - backend may not be running')
                setError('Cannot connect to backend - check if server is running')
            } else {
                setError(err.message)
            }
            // Don't break the app if plugins fail to load - set empty array and continue
            setPlugins([])
        } finally {
            // Always set loading to false, even on error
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

