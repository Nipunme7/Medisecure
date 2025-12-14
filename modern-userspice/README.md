# Modern UserSpice

A modern, extensible user management and authentication system built with FastAPI and React. Features a revolutionary **100% dynamic plugin system** that allows plugins to be added or removed without any code changes to the core application.

## Table of Contents

- [Features](#features)
- [Architecture Overview](#architecture-overview)
- [Tech Stack](#tech-stack)
- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [Plugin System](#plugin-system)
- [API Documentation](#api-documentation)
- [Development](#development)
- [External Authentication](#external-authentication)
- [Contributing](#contributing)

---

## Features

### Core Features

- **JWT Authentication**: Secure token-based authentication with refresh tokens
- **User Management**: Full CRUD operations for users with role-based access control
- **Role-Based Access Control (RBAC)**: Flexible permission system with role assignments
- **Multi-Tenancy Support**: Tenant isolation for enterprise deployments
- **Dynamic Plugin System**: Add/remove plugins without touching core code
- **Modern UI**: Beautiful, responsive React frontend with Tailwind CSS
- **RESTful API**: Well-structured FastAPI backend with OpenAPI documentation
- **Automatic API Documentation**: Interactive Swagger UI and ReDoc

### Plugin Features

- **Auto-Discovery**: Plugins are automatically discovered and loaded
- **Hot Reload**: Plugins can be reloaded during development
- **Plugin-Specific Permissions**: Each plugin can define its own permissions and roles
- **Isolated Roles**: Plugin roles don't appear in main dashboard (clean separation)
- **React Context Integration**: Plugins can provide React contexts for state management
- **Dynamic Routing**: Plugin routes are automatically registered

### Security Features

- **Password Hashing**: Bcrypt password hashing
- **JWT Tokens**: Secure token-based authentication
- **CORS Configuration**: Configurable cross-origin resource sharing
- **Input Validation**: Pydantic schemas for request/response validation
- **External Auth Library**: Standalone JavaScript library for external websites

---

## Architecture Overview

Modern UserSpice follows a **modular, plugin-based architecture** with clear separation between:

- **Backend (FastAPI)**: RESTful API server with dynamic plugin loading
- **Frontend (React + Vite)**: Single-page application with dynamic route generation
- **Plugins**: Self-contained modules with backend routes and frontend components

### How It Works

1. **Backend Startup**:
   - Scans `/plugins/` directory for plugin folders
   - Dynamically imports plugin backend modules
   - Registers plugin routes with FastAPI
   - Initializes database (creates tables for core + plugins)
   - Initializes plugin permissions and roles

2. **Frontend Startup**:
   - Fetches plugin metadata from backend API
   - Discovers plugin components using Vite's `import.meta.glob()`
   - Wraps app with plugin React context providers
   - Generates routes dynamically from plugin metadata

3. **Plugin Integration**:
   - Plugins are discovered automatically (no configuration needed)
   - Backend routes are registered with prefix `/plugins/{plugin_name}/`
   - Frontend components are lazy-loaded when routes are accessed
   - Plugin contexts provide state management across plugin components

**Key Innovation**: **100% Dynamic Plugin System** - Plugins are discovered, loaded, and integrated automatically. To add a plugin, just create a folder in `/plugins/`. To remove a plugin, just delete the folder. No core code changes needed!

---

## Tech Stack

### Backend
- **FastAPI**: Modern, fast web framework for building APIs
- **SQLAlchemy**: SQL toolkit and ORM
- **Pydantic**: Data validation using Python type annotations
- **Python-JOSE**: JWT token creation and validation
- **Passlib**: Password hashing
- **Uvicorn**: ASGI server

### Frontend
- **React 18**: UI library
- **Vite**: Next-generation frontend build tool
- **React Router**: Client-side routing
- **Tailwind CSS**: Utility-first CSS framework
- **Axios**: HTTP client (via custom API service)

### Database
- **SQLite**: Default development database
- **PostgreSQL**: Production database (configurable)

### Development Tools
- **Docker & Docker Compose**: Containerization
- **Nginx**: Reverse proxy (production)
- **ESLint**: Code linting
- **Pytest**: Testing framework

---

## Quick Start

### Prerequisites

- **Python 3.9+**
- **Node.js 18+** and npm
- **Git**

### Installation

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd modern-userspice
   ```

2. **Backend Setup**:
   ```bash
   cd backend
   python3 -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```

3. **Frontend Setup**:
   ```bash
   cd frontend
   npm install
   ```

4. **Environment Configuration**:
   
   Create `.env` file in `backend/` directory:
   ```env
   DATABASE_URL=sqlite:///./modern_userspice.db
   SECRET_KEY=your-super-secret-key-here-change-this-in-production
   DEBUG=True
   ```

### Running the Application

1. **Start Backend** (from `backend/` directory):
   ```bash
   python3 -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```
   
   Backend will be available at:
   - **API**: http://localhost:8000
   - **API Docs**: http://localhost:8000/docs
   - **ReDoc**: http://localhost:8000/redoc

2. **Start Frontend** (from `frontend/` directory):
   ```bash
   npm run dev
   ```
   
   Frontend will be available at:
   - **Application**: http://localhost:5173

3. **Access the Application**:
   - Open http://localhost:5173 in your browser
   - Register a new user or use default admin credentials
   - Explore the dashboard and plugins!

### Default Credentials

After first startup, you can:
- **Register a new user** via the registration form
- The first user registered automatically gets admin role
- Or manually create users via the Users page (if you have admin access)

---

## Project Structure

```
modern-userspice/
├── backend/                 # FastAPI backend
│   ├── api/v1/endpoints/   # API route handlers
│   ├── core/               # Core functionality
│   │   ├── config.py       # Application settings
│   │   ├── db.py           # Database setup
│   │   ├── plugin_loader.py # Dynamic plugin loader
│   │   └── security.py     # Authentication utilities
│   ├── models/             # SQLAlchemy models
│   ├── services/           # Business logic layer
│   ├── static/js/          # Static files (auth library)
│   └── main.py             # Application entry point
│
├── frontend/               # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── pages/          # Page components
│   │   ├── contexts/       # React contexts
│   │   ├── hooks/          # Custom React hooks
│   │   ├── services/       # API service layer
│   │   └── App.jsx         # Main app component
│   └── package.json
│
├── plugins/                # Dynamic plugins
│   ├── clinical/           # Clinical Trials plugin
│   │   ├── backend/        # Plugin backend
│   │   └── frontend/       # Plugin frontend
│   └── inventory/          # Example inventory plugin
│
├── nginx/                  # Nginx configuration
├── scripts/                # Setup scripts
└── docker-compose.yml      # Docker orchestration
```

For detailed file structure documentation, see [FILE_STRUCTURE.md](./FILE_STRUCTURE.md).

---

## Plugin System

Modern UserSpice features a **revolutionary 100% dynamic plugin system**. Plugins are automatically discovered and integrated without any code changes to the core application.

### Creating a Plugin

1. **Create plugin directory**:
   ```bash
   mkdir -p plugins/myplugin/backend
   mkdir -p plugins/myplugin/frontend/components
   ```

2. **Backend Plugin** (`plugins/myplugin/backend/__init__.py`):
   ```python
   from fastapi import APIRouter
   from .routes import router
   from .models import MyModel
   from .permissions import init_myplugin_plugin
   
   # Export router for plugin loader
   __all__ = ["router", "init_myplugin_plugin"]
   
   PLUGIN_METADATA = {
       "name": "myplugin",
       "display_name": "My Plugin",
       "version": "1.0.0",
       "icon": "",
       "routes": [
           {
               "path": "/dashboard",
               "component_name": "Dashboard"
           }
       ]
   }
   
   def get_plugin_metadata():
       return PLUGIN_METADATA
   ```

3. **Backend Routes** (`plugins/myplugin/backend/routes.py`):
   ```python
   from fastapi import APIRouter, Depends
   
   router = APIRouter()
   
   @router.get("/items")
   def get_items():
       return {"items": []}
   ```

4. **Frontend Component** (`plugins/myplugin/frontend/components/Dashboard.jsx`):
   ```jsx
   export default function Dashboard() {
       return <div>My Plugin Dashboard</div>
   }
   ```

5. **That's it!** The plugin is automatically discovered and loaded.

### Plugin Conventions

**Backend**:
- Plugin name = directory name (e.g., `clinical/` → plugin name "clinical")
- Must export `router` (FastAPI router) in `backend/__init__.py`
- Can export `init_{plugin}_plugin(db)` function for permissions/roles
- Models must inherit from `Base` (from `core.db`)
- Routes are automatically prefixed with `/plugins/{plugin_name}/`

**Frontend**:
- Components in `frontend/components/`
- Component names should match route `component_name` in metadata
- Can provide React contexts via `frontend/providers/`
- Components discovered via `import.meta.glob()` pattern

### Example Plugins

- **Clinical Plugin**: Full clinical trials management system
- **Inventory Plugin**: Basic inventory management example

See `plugins/clinical/` for a complete plugin example.

---

## API Documentation

### Authentication

All API requests (except login/register) require authentication via JWT token in the `Authorization` header:

```
Authorization: Bearer <access_token>
```

### Core Endpoints

- **`POST /api/v1/auth/login`**: User login
- **`POST /api/v1/auth/register`**: User registration
- **`POST /api/v1/auth/refresh`**: Refresh access token

- **`GET /api/v1/users`**: List users
- **`POST /api/v1/users`**: Create user
- **`GET /api/v1/users/{id}`**: Get user
- **`PUT /api/v1/users/{id}`**: Update user
- **`DELETE /api/v1/users/{id}`**: Delete user

- **`GET /api/v1/roles`**: List roles (filters plugin roles)
- **`POST /api/v1/roles`**: Create role
- **`GET /api/v1/roles/{id}`**: Get role
- **`PUT /api/v1/roles/{id}`**: Update role
- **`DELETE /api/v1/roles/{id}`**: Delete role

- **`GET /api/v1/plugins/`**: Get plugin metadata

### Plugin Endpoints

Plugin endpoints are automatically prefixed with `/plugins/{plugin_name}/`:

- **Clinical Plugin**: `/plugins/clinical/trials`, `/plugins/clinical/trials/{id}/subjects`, etc.

### Interactive Documentation

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

---

## Development

### Backend Development

```bash
cd backend
source venv/bin/activate
python3 -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend Development

```bash
cd frontend
npm run dev
```

### Running Tests

**Backend**:
```bash
cd backend
pytest
```

**Frontend**:
```bash
cd frontend
npm test
```

### Code Style

- **Backend**: Follow PEP 8, use type hints
- **Frontend**: ESLint configured, follow React best practices

### Database Migrations

Currently using SQLAlchemy with automatic table creation. For production, consider using Alembic for migrations (already included in requirements.txt).

---

## External Authentication

Modern UserSpice provides a standalone JavaScript library (`modern-userspice-auth.js`) that external websites can use for authentication.

### Using the Auth Library

1. **Include the script**:
   ```html
   <script src="http://your-backend-url/static/js/modern-userspice-auth.js"></script>
   ```

2. **Configure** (optional, for production):
   ```javascript
   ModernUserSpiceAuth.configure({
       baseURL: 'https://your-backend-url.com',
       loginPage: 'https://your-backend-url.com/login'
   });
   ```

3. **Protect a page**:
   ```javascript
   ModernUserSpiceAuth.securePage({
       onSuccess: function(userData) {
           console.log('User is logged in:', userData);
           // Your page logic here
       }
   });
   ```

### Testing External Authentication

A test HTML file is provided at `external-app-tests/test.html`. To test:

1. Start the backend server
2. Serve the test HTML:
   ```bash
   cd external-app-tests
   python3 -m http.server 8080
   ```
3. Open http://localhost:8080/test.html

See `external-app-tests/HOW_TO_CONFIGURE.md` for detailed configuration instructions.

---

## Docker Deployment

### Using Docker Compose

```bash
docker-compose up -d
```

This starts:
- Backend API (port 8000)
- Frontend (port 5173)
- Nginx reverse proxy (port 80)
- PostgreSQL database (if configured)

### Building Individual Containers

**Backend**:
```bash
cd backend
docker build -t modern-userspice-backend .
```

**Frontend**:
```bash
cd frontend
docker build -t modern-userspice-frontend .
```

---

## Contributing

Contributions are welcome! Please follow these guidelines:

1. **Fork the repository**
2. **Create a feature branch**: `git checkout -b feature/my-feature`
3. **Commit your changes**: `git commit -am 'Add my feature'`
4. **Push to the branch**: `git push origin feature/my-feature`
5. **Submit a Pull Request**

### Development Guidelines

- Write clear commit messages
- Add tests for new features
- Update documentation as needed
- Follow existing code style
- Ensure all tests pass

---

## License

[Specify your license here]

---

## Acknowledgments

- FastAPI community
- React team
- All contributors and plugin developers

---

## Support

For issues, questions, or contributions:
- Open an issue on GitHub
- Check existing documentation
- Review `FILE_STRUCTURE.md` for detailed architecture

---

## Roadmap

- [ ] Enhanced multi-tenancy features
- [ ] Email notifications
- [ ] File upload management
- [ ] Advanced plugin marketplace
- [ ] GraphQL API support
- [ ] Real-time features (WebSockets)
- [ ] Mobile app support

---

**Built with FastAPI and React**

