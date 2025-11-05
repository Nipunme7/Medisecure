/**
 * Node.js + Express Frontend Server
 * Serves HTML/JS frontend and acts as a proxy to Modern UserSpice API
 */

const express = require('express');
const path = require('path');

const app = express();
const PORT = 8081;
const API_BASE_URL = 'http://localhost:8000';

// Middleware
app.use(express.json());

// Proxy middleware - forward all /api/* requests to FastAPI backend
app.use('/api', async (req, res) => {
    try {
        // Reconstruct the full path
        const fullPath = req.originalUrl;
        const url = `${API_BASE_URL}${fullPath}`;
        console.log(`🔄 Proxying ${req.method} ${fullPath} → ${url}`);

        const response = await fetch(url, {
            method: req.method,
            headers: {
                ...req.headers,
                host: undefined, // Remove host header
                'content-type': req.headers['content-type'] || 'application/json'
            },
            body: req.method !== 'GET' && req.method !== 'HEAD'
                ? JSON.stringify(req.body)
                : undefined
        });

        const data = await response.text();
        res.status(response.status).send(data);
    } catch (error) {
        console.error('❌ Proxy error:', error);
        res.status(500).json({ error: 'Proxy error', details: error.message });
    }
});

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Node.js frontend server running at http://localhost:${PORT}`);
    console.log(`   Open your browser and navigate to: http://localhost:${PORT}`);
    console.log(`📡 Proxying API requests to ${API_BASE_URL}`);
});

