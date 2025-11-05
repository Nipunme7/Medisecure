# Modern UserSpice

A modular, extensible user management framework built with modern technologies, inspired by UserSpice but designed for the modern web.

## 🏗️ Architecture

- **Backend**: FastAPI (Python) - High-performance API endpoints
- **Frontend**: React + Vite - Modern, fast UI development  
- **Reverse Proxy**: Nginx - Routing, load balancing, and security
- **Database**: PostgreSQL - Multi-tenant database architecture
- **Containerization**: Docker & Docker Compose

## 🚀 Core Features

### Authentication & Authorization
- JWT and OAuth2-based authentication
- Role-based access control (RBAC)
- Multi-role assignment per user
- Secure password hashing and validation

### Multi-Tenancy
- Central registry database for tenant information
- Separate database per tenant for isolation and compliance
- Automatic database routing based on tenant headers
- HIPAA-ready architecture

### External App Integration
- REST API with secure headers (JWT, Tenant-ID, API-Key)
- Support for both human-facing frontends and machine-to-machine access
- No direct database connections - all access via secure HTTP(S)

### Plugin Architecture
- Auto-registering plugin system for both backend and frontend
- Extensible without modifying core system
- Plugin-based routing and component loading

## 📁 Project Structure

```
modern-userspice/
├── backend/                 # FastAPI backend
│   ├── core/               # Core modules (auth, users, roles, tenants)
│   ├── api/                # API routes
│   ├── models/             # Database models
│   ├── services/           # Business logic
│   └── utils/              # Utility functions
├── frontend/               # React + Vite frontend
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── pages/          # Application pages
│   │   ├── plugins/        # Plugin components
│   │   └── store/          # State management
├── plugins/                # Extensible plugins
│   ├── clinical/           # Clinical trials plugin
│   └── inventory/          # Inventory management plugin
├── nginx/                  # Nginx configuration
├── docker-compose.yml      # Docker orchestration
└── README.md
```

## 🛠️ Quick Start

### Prerequisites
- Docker and Docker Compose
- Node.js 18+ (for local development)
- Python 3.11+ (for local development)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd modern-userspice
   ```

2. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Start with Docker**
   ```bash
   docker-compose up -d
   ```

4. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - API Documentation: http://localhost:8000/docs

### Development Setup

1. **Backend Development**
   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

2. **Frontend Development**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## 🔌 Plugin Development

### Creating a Plugin

1. **Backend Plugin Structure**
   ```
   plugins/your-plugin/
   ├── backend/
   │   ├── routes/          # API routes
   │   ├── models.py        # Database models
   │   └── services/        # Business logic
   ```

2. **Frontend Plugin Structure**
   ```
   plugins/your-plugin/
   ├── frontend/
   │   ├── components/      # React components
   │   ├── pages/           # Plugin pages
   │   └── routes.js        # Plugin routes
   ```

### Plugin Registration
Plugins are automatically discovered and registered by the system. No manual registration required!

## 🔐 Security Features

- JWT token-based authentication
- OAuth2 integration
- Role-based access control
- Multi-tenant data isolation
- API key authentication for external apps
- CORS configuration
- Rate limiting via Nginx
- Secure password hashing

## 🌐 API Documentation

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

### Authentication Headers
```http
Authorization: Bearer <JWT_TOKEN>
X-Tenant-ID: <tenant_id>
X-API-Key: <api_key>
```

## 🧪 Testing

```bash
# Backend tests
cd backend
pytest

# Frontend tests
cd frontend
npm test

# Integration tests
docker-compose -f docker-compose.test.yml up
```

## 📚 Documentation

- [API Documentation](docs/api.md)
- [Plugin Development Guide](docs/plugins.md)
- [Multi-tenancy Guide](docs/multi-tenancy.md)
- [Security Guide](docs/security.md)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

- Documentation: [docs/](docs/)
- Issues: [GitHub Issues](https://github.com/your-org/modern-userspice/issues)
- Discussions: [GitHub Discussions](https://github.com/your-org/modern-userspice/discussions)

## 🎯 Roadmap

- [x] Core authentication system
- [x] Multi-tenancy architecture
- [x] Plugin system
- [ ] Advanced role management
- [ ] Audit logging
- [ ] Advanced security features
- [ ] Performance optimization
- [ ] Mobile app support
