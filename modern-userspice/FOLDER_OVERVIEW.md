# Main App Folder Structure - Quick Reference

## Root Directory

- **`backend/`** - FastAPI Python backend with REST API endpoints, authentication, database management, and plugin loading
- **`frontend/`** - React + Vite frontend application with dynamic plugin component loading and route generation
- **`plugins/`** - Dynamic plugin modules that are auto-discovered and loaded (clinical, inventory, etc.)
- **`nginx/`** - Nginx reverse proxy configuration for production deployment
- **`scripts/`** - Setup and utility scripts for database initialization and deployment
- **`docs/`** - Additional documentation files
- **`docker-compose.yml`** - Docker orchestration configuration for all services
- **`README.md`** - Main project documentation
- **`FILE_STRUCTURE.md`** - Detailed file structure documentation

---

## Backend (`/backend/`)

### Core Files
- **`main.py`** - FastAPI application entry point, loads plugins, initializes database, registers routes
- **`requirements.txt`** - Python package dependencies
- **`Dockerfile`** - Backend container configuration
- **`.env`** - Environment variables (database URLs, JWT secrets, API keys)

### Folders

**`api/v1/endpoints/`** - REST API endpoint handlers
- **`auth.py`** - Login, register, logout, token refresh endpoints
- **`users.py`** - User CRUD and role assignment endpoints
- **`roles.py`** - Role CRUD and permission management endpoints
- **`tenants.py`** - Tenant management endpoints
- **`plugins.py`** - Plugin metadata endpoint for frontend

**`core/`** - Core application functionality
- **`config.py`** - Application settings and environment variables
- **`db.py`** - Database engine, sessions, table initialization
- **`plugin_loader.py`** - Dynamic plugin discovery and loading system
- **`security.py`** - Password hashing, JWT token creation/validation

**`models/`** - SQLAlchemy database models and Pydantic schemas
- **`user.py`** - User model and schemas
- **`role.py`** - Role model with plugin_name support
- **`tenant.py`** - Tenant model
- **`schemas.py`** - Shared validation schemas

**`services/`** - Business logic layer
- **`auth_service.py`** - Authentication business logic
- **`user_service.py`** - User management business logic
- **`role_service.py`** - Role management business logic
- **`init_data.py`** - Creates default roles and tenant
- **`role_filter.py`** - Filters plugin-specific roles from main dashboard

**`static/js/`** - Static files served by backend
- **`modern-userspice-auth.js`** - External authentication library for external websites

**`utils/`** - Utility functions (currently empty)

---

## Frontend (`/frontend/`)

### Core Files
- **`package.json`** - Node.js dependencies and npm scripts
- **`vite.config.js`** - Vite build tool configuration
- **`tailwind.config.js`** - Tailwind CSS configuration
- **`index.html`** - HTML entry point
- **`Dockerfile`** - Frontend container configuration

### Folders

**`src/`** - Source code

- **`main.jsx`** - React application entry point
- **`App.jsx`** - Main app component, routing, plugin loading
- **`index.css`** - Global CSS styles and Tailwind directives

**`src/pages/`** - Main application pages
- **`LoginPage.jsx`** - Login and registration page
- **`DashboardPage.jsx`** - Main dashboard with stats
- **`UsersPage.jsx`** - User management interface
- **`RolesPage.jsx`** - Role management interface
- **`SettingsPage.jsx`** - User settings page

**`src/components/`** - React components

- **`common/Navbar.jsx`** - Top navigation bar with user menu
- **`common/Sidebar.jsx`** - Sidebar navigation with plugin menu items
- **`common/ProtectedRoute.jsx`** - Route protection wrapper (redirects to login if not authenticated)
- **`plugins/PluginLoader.jsx`** - Dynamically loads plugin components based on routes
- **`plugins/PluginProviderLoader.jsx`** - Discovers and wraps app with plugin React context providers

**`src/contexts/`** - React Context providers
- **`AuthContext.jsx`** - Authentication state management (user, login, logout)

**`src/hooks/`** - Custom React hooks
- **`usePlugins.js`** - Fetches plugin metadata from backend API

**`src/services/`** - API service layer
- **`api.js`** - Centralized API service for all backend communication

**`src/routes/`** - Empty (routes defined in App.jsx)

**`src/store/`** - Empty (using React Context API instead of Redux)

**`src/types/`** - Empty (JavaScript, not TypeScript)

**`src/utils/`** - Empty (utility functions can be added here)

---

## Plugins (`/plugins/`)

### Clinical Plugin (`/plugins/clinical/`)

**Backend:**
- **`backend/__init__.py`** - Plugin entry point, exports router and metadata
- **`backend/routes.py`** - Clinical trial/subject/user endpoints
- **`backend/models.py`** - ClinicalTrial, ClinicalSubject, UserTrialRole models
- **`backend/schemas.py`** - Pydantic validation schemas
- **`backend/permissions.py`** - Initializes clinical roles and permissions

**Frontend:**
- **`frontend/components/ClinicalAdminPage.jsx`** - Admin panel for clinical management (4 tabs: Trials, Subjects, Assignments, System Roles)
- **`frontend/components/ClinicalDashboard.jsx`** - Main clinical dashboard with role-based views
- **`frontend/components/ClinicalLayout.jsx`** - Layout wrapper for clinical pages
- **`frontend/components/ClinicalSidebar.jsx`** - Sidebar with trial/role selector
- **`frontend/components/TrialRoleSelector.jsx`** - Trial and role selection component
- **`frontend/contexts/ClinicalTrialContext.jsx`** - React context for trial state management
- **`frontend/providers/ClinicalTrialProvider.jsx`** - Context provider wrapper for PluginProviderLoader

### Inventory Plugin (`/plugins/inventory/`)

**Backend:**
- **`backend/__init__.py`** - Plugin entry point
- **`backend/routes.py`** - Basic route handlers

**Frontend:**
- **`frontend/components/InventoryDashboard.jsx`** - Basic inventory dashboard component

---

## Nginx (`/nginx/`)

- **`nginx.conf`** - Nginx reverse proxy configuration for production deployment

---

## Scripts (`/scripts/`)

- **`init-db.sql`** - Database initialization SQL scripts
- **`setup.sh`** - Setup and deployment scripts

---

## Summary

**Backend**: FastAPI REST API with dynamic plugin loading, JWT authentication, SQLAlchemy ORM, and role-based access control.

**Frontend**: React SPA with dynamic plugin component discovery, route generation, and React Context providers for state management.

**Plugins**: Self-contained modules with backend routes/models and frontend components/contexts that are auto-discovered and integrated.

**Key Innovation**: 100% dynamic plugin system - plugins are discovered at build time (frontend) and runtime (backend), requiring zero configuration or core code changes.

