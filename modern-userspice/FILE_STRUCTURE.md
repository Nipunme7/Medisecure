# Complete File Structure Documentation

## Root Directory (`/modern-userspice/`)

**Purpose**: Root directory of the Modern UserSpice application containing all backend, frontend, plugins, and configuration files.

### Key Configuration Files
- **`docker-compose.yml`**: Docker Compose configuration for orchestrating all services (backend, frontend, nginx, database). Defines service dependencies, network configuration, environment variables, and volume mounts. Allows running the entire application stack with a single command.

- **`README.md`**: Main project documentation including setup instructions, architecture overview, features list, and usage guidelines. First point of reference for developers.

### Documentation Files
- Various `.md` files documenting plugin system journey, security plans, role system explanations, external authentication, etc.

### Main Directories
- **`backend/`**: FastAPI Python backend application providing REST API
- **`frontend/`**: React + Vite JavaScript frontend application providing UI
- **`plugins/`**: Dynamic plugin modules (clinical, inventory, etc.)
- **`nginx/`**: Nginx reverse proxy configuration for production deployment
- **`scripts/`**: Setup and utility scripts for database initialization

---

## Backend (`/backend/`)

**Purpose**: FastAPI backend application providing REST API endpoints, authentication, database management, and dynamic plugin loading.

### Entry Point
- **`main.py`**: 
  - FastAPI application entry point
  - Defines application lifespan manager using `@asynccontextmanager`
  - **Startup sequence**:
    1. Loads plugins FIRST (to register plugin models with SQLAlchemy Base)
    2. Registers plugin routes with FastAPI app
    3. Initializes database (creates all tables for core + plugins)
    4. Initializes plugin permissions and roles (calls each plugin's init function)
  - Configures CORS middleware (allows all origins in development)
  - Registers all API routes via `api/v1/api.py`
  - Creates FastAPI app instance with title, description, version
  - Runs on port 8000 by default (configurable via environment)

### Configuration Files
- **`requirements.txt`**: Python package dependencies including FastAPI, SQLAlchemy, Pydantic, python-jose, passlib, python-decouple, etc. Used by pip to install all required packages.

- **`Dockerfile`**: Docker container configuration for backend deployment. Defines base image, installs dependencies, copies code, exposes port 8000, runs uvicorn server.

- **`.env`**: Environment variables file (not committed to repo) containing:
  - Database URLs (SQLite for dev, PostgreSQL for production)
  - JWT secret keys
  - API keys
  - Debug settings
  - CORS origins

### Database Files (Development)
- **`modern_userspice.db`**: SQLite database file (development environment). Contains all tables for users, roles, permissions, tenants, and plugin tables.

- **`modern_userspice.db-shm`**: SQLite shared memory file for WAL mode

- **`modern_userspice.db-wal`**: SQLite write-ahead log file for better concurrency

---

### API Routes (`/backend/api/v1/endpoints/`)

**Purpose**: REST API endpoint definitions organized by resource type. All endpoints are prefixed with `/api/v1`.

- **`auth.py`**: 
  - **Authentication endpoints**:
    - `POST /api/v1/auth/login`: User login, validates credentials, returns JWT tokens
    - `POST /api/v1/auth/register`: User registration, creates new user account
    - `POST /api/v1/auth/logout`: Logout (client-side token removal)
    - `POST /api/v1/auth/refresh`: Refresh access token using refresh token
  - Uses OAuth2 password flow
  - JWT token generation using `security.py` utilities
  - Password validation using `auth_service.py`
  - Returns access_token and refresh_token
  - Token expiration: 24 hours (access), 7 days (refresh)

- **`users.py`**: 
  - **User CRUD endpoints**:
    - `GET /api/v1/users`: List all users (with filtering)
    - `GET /api/v1/users/{id}`: Get user by ID
    - `POST /api/v1/users`: Create new user
    - `PUT /api/v1/users/{id}`: Update user
    - `DELETE /api/v1/users/{id}`: Delete user
  - **User role management**:
    - `POST /api/v1/users/{id}/roles/{role_id}`: Assign role to user
    - `DELETE /api/v1/users/{id}/roles/{role_id}`: Remove role from user
  - Uses `user_service.py` for business logic
  - **Important**: Filters out plugin-specific roles when displaying users in main dashboard (only shows core system roles)
  - Permission checks for admin-only operations

- **`roles.py`**: 
  - **Role CRUD endpoints**:
    - `GET /api/v1/roles`: List all roles (filters plugin roles for main dashboard)
    - `GET /api/v1/roles/{id}`: Get role by ID with permissions
    - `POST /api/v1/roles`: Create new role
    - `PUT /api/v1/roles/{id}`: Update role
    - `DELETE /api/v1/roles/{id}`: Delete role
  - **Permission management**:
    - `POST /api/v1/roles/{id}/permissions/{permission_id}`: Assign permission to role
    - `DELETE /api/v1/roles/{id}/permissions/{permission_id}`: Remove permission from role
  - Uses `role_service.py` for business logic
  - **Important**: Filters out plugin-specific roles - only shows core system roles in main Roles page
  - Supports `plugin_name` field for plugin-specific roles

- **`tenants.py`**: 
  - **Tenant management endpoints**:
    - `GET /api/v1/tenants`: List tenants
    - `POST /api/v1/tenants`: Create tenant
    - Multi-tenancy support for isolating data per organization
  - Used for multi-tenant architecture (future expansion)

- **`plugins.py`**: 
  - **Plugin metadata endpoint**: `GET /api/v1/plugins/`
  - Returns array of plugin metadata including:
    - Plugin name and display name
    - Plugin routes and paths
    - Menu items for navigation
    - Custom routes (like admin pages)
    - Version and icon
  - Used by frontend to discover available plugins and generate routes dynamically
  - Calls `plugin_loader.py` to get plugin information

- **`api.py`** (in `/backend/api/v1/`): 
  - Main API router that aggregates all v1 endpoints
  - Defines API prefix (`/api/v1`)
  - Registers all endpoint routers (auth, users, roles, tenants, plugins)
  - Imported by `main.py` and included in FastAPI app

---

### Core (`/backend/core/`)

**Purpose**: Core application modules providing fundamental functionality used throughout the application.

- **`config.py`**: 
  - Application settings using Pydantic BaseSettings
  - Loads from environment variables (`.env` file) using `python-decouple`
  - **Key settings**:
    - `PROJECT_NAME`: "Modern UserSpice"
    - `DATABASE_URL`: Database connection string (SQLite for dev, PostgreSQL for prod)
    - `SECRET_KEY`: JWT secret key for token signing
    - `ACCESS_TOKEN_EXPIRE_MINUTES`: Token expiration (1440 = 24 hours)
    - `REFRESH_TOKEN_EXPIRE_DAYS`: Refresh token expiration (7 days)
    - `API_V1_STR`: API prefix ("/api/v1")
    - `BACKEND_CORS_ORIGINS`: Allowed CORS origins
  - Provides `settings` object imported throughout the application

- **`db.py`**: 
  - **SQLAlchemy database engine and session management**
  - Creates database engine with connection pooling
  - **For SQLite**: Enables WAL mode for better concurrency
  - `SessionLocal`: Session factory for dependency injection
  - `Base`: Declarative base class that all models inherit from
  - **`init_db()` function**:
    - Imports all core models to register them with Base.metadata
    - Plugin models are already registered when plugins are loaded
    - Creates all tables using `Base.metadata.create_all()`
    - Calls `init_default_data()` to seed initial data
    - Called during application startup in `main.py`
  - `get_db()`: Dependency function for FastAPI route handlers
  - Provides database sessions to route handlers

- **`plugin_loader.py`**: 
  - **Core of dynamic plugin system**
  - `PluginManager` class manages plugin lifecycle:
    - `load_plugins()`: Scans `/plugins/` directory for plugin folders
    - `load_plugin(plugin_name)`: Loads a specific plugin
    - `get_plugin(plugin_name)`: Gets plugin metadata
    - `list_plugins()`: Returns list of loaded plugin names
    - `get_plugin_routes()`: Returns all plugin routes for registration
  - **Plugin discovery**: Uses `pathlib` to scan directory, filters out hidden folders
  - **Dynamic import**: Uses Python's `importlib` to import plugin modules
  - **Backend plugin loading**:
    - Imports `plugins.{name}.backend` module
    - Checks for `router` attribute (FastAPI router)
    - Registers router with prefix `/plugins/{name}/`
    - Stores plugin metadata
  - **Frontend plugin loading**:
    - Imports `plugins.{name}.frontend` module
    - Checks for `components` attribute
    - Stores component information
  - **Error handling**: Gracefully handles missing plugins, import errors
  - Global `plugin_manager` instance used throughout application

- **`security.py`**: 
  - **Password hashing and verification**:
    - `hash_password(password)`: Hashes password using bcrypt
    - `verify_password(plain_password, hashed_password)`: Verifies password
  - **JWT token creation**:
    - `create_access_token(data, expires_delta)`: Creates JWT access token
    - `create_refresh_token(data)`: Creates JWT refresh token
    - Uses `python-jose` library
    - Signs tokens with SECRET_KEY from config
  - **JWT token validation**:
    - `decode_token(token)`: Decodes and validates JWT token
    - Handles token expiration
    - Returns token payload (user data)
  - **OAuth2 utilities**: Password flow helpers

- **`security_enhanced.py`**: 
  - Enhanced security utilities (if additional security features are needed)
  - Currently minimal or empty

- **`middleware_tenant.py`**: 
  - Tenant-specific middleware
  - Handles tenant routing and context
  - Extracts tenant information from headers/request
  - Sets tenant context for database routing (multi-tenant support)

### Core Subdirectories (currently mostly empty, reserved for future use)
- **`auth/`**: Authentication-related utilities (currently only `__init__.py`)
- **`users/`**: User-related utilities (currently only `__init__.py`)
- **`roles/`**: Role-related utilities (currently only `__init__.py`)
- **`tenants/`**: Tenant-related utilities (currently only `__init__.py`)
- **`plugins/`**: Plugin-related utilities (empty)
- **`middleware/`**: Custom middleware implementations (empty)

---

### Models (`/backend/models/`)

**Purpose**: Database models (SQLAlchemy ORM) and Pydantic validation schemas. Models define database table structure, relationships, and validation rules.

- **`user.py`**: 
  - **`User` SQLAlchemy model**:
    - Fields: `id`, `username`, `email`, `password_hash`, `full_name`, `created_at`, `updated_at`, `is_active`, `tenant_id`
    - Relationships: `roles` (many-to-many via `user_roles` table)
    - Table name: `users`
  - **Pydantic schemas**:
    - `UserBase`: Base schema with common fields
    - `UserCreate`: Schema for creating users (includes password, validation rules)
    - `UserResponse`: Schema for API responses (excludes password_hash)
    - `UserUpdate`: Schema for updating users (all fields optional)
  - **User-role relationships**: Many-to-many relationship through `user_roles` association table

- **`role.py`**: 
  - **`Role` SQLAlchemy model**:
    - Fields: `id`, `name`, `description`, `is_system_role`, `plugin_name`, `created_at`
    - Relationships: `permissions` (many-to-many), `users` (many-to-many)
    - Table name: `roles`
    - **Key feature**: `plugin_name` field (nullable) to identify plugin-specific roles
  - **Pydantic schemas**:
    - `RoleBase`: Base schema
    - `RoleCreate`: Schema for creating roles (includes optional `plugin_name` for plugin roles)
    - `RoleResponse`: Schema for API responses (includes permissions and user count)
    - `RoleUpdate`: Schema for updating roles
  - **Role-permission relationships**: Many-to-many through `role_permissions` table

- **`tenant.py`**: 
  - **`Tenant` SQLAlchemy model**:
    - Fields: `id`, `name`, `domain`, `created_at`, etc.
    - Used for multi-tenancy support
    - Table name: `tenants`
  - **Pydantic schemas**: Tenant creation and response schemas

- **`schemas.py`**: 
  - Shared Pydantic schemas used across multiple models
  - Common validation schemas
  - Base schemas for inheritance
  - Token schemas (Token, TokenData)

---

### Services (`/backend/services/`)

**Purpose**: Business logic layer - services contain core business logic separate from API endpoints. This follows the separation of concerns principle.

- **`auth_service.py`**: 
  - **Authentication business logic**:
    - `authenticate_user(db, email, password)`: Validates user credentials
      - Retrieves user from database by email
      - Verifies password using `security.verify_password()`
      - Returns user if valid, None if invalid
    - `create_user(db, user_data)`: Creates new user
      - Validates user data
      - Hashes password using `security.hash_password()`
      - Creates user in database
      - Returns created user
    - Token management logic
    - Password validation rules (length, complexity)

- **`user_service.py`**: 
  - **User business logic**:
    - `get_user(db, user_id)`: Retrieves user by ID
    - `get_users(db, skip, limit)`: Lists users with pagination
    - `create_user(db, user_data)`: Creates new user
    - `update_user(db, user_id, user_data)`: Updates user
    - `delete_user(db, user_id)`: Deletes user
    - `assign_role_to_user(db, user_id, role_id)`: Assigns role to user
    - `remove_role_from_user(db, user_id, role_id)`: Removes role from user
    - User filtering and querying logic
    - User validation and business rules

- **`role_service.py`**: 
  - **Role business logic**:
    - `get_role(db, role_id)`: Retrieves role by ID with permissions
    - `get_roles(db, skip, limit)`: Lists roles
    - `create_role(db, role_data)`: Creates new role
      - **Key feature**: Accepts `plugin_name` in role_data for plugin-specific roles
      - Sets `is_system_role=False` for plugin roles
    - `update_role(db, role_id, role_data)`: Updates role
    - `delete_role(db, role_id)`: Deletes role
    - `assign_permission_to_role(db, role_id, permission_id)`: Assigns permission
    - `remove_permission_from_role(db, role_id, permission_id)`: Removes permission
    - Role validation logic

- **`init_data.py`**: 
  - **Database initialization data**:
    - `create_default_roles(db)`: Creates default roles if they don't exist
      - Creates "admin" role with all permissions
      - Creates "user" role with basic permissions
    - `create_default_tenant(db)`: Creates default tenant if none exists
    - `init_default_data(db)`: Main function called during database initialization
      - Calls all initialization functions
      - Seeds initial data for development
  - Called by `db.init_db()` during application startup

- **`role_filter.py`**: 
  - **Utility functions for filtering roles**:
    - `get_filtered_roles_query(db, query=None)`: Filters query to exclude plugin roles
      - Returns query filtered to only core roles (`plugin_name IS NULL`)
    - `filter_user_roles(user_roles)`: Filters user roles list
      - Removes plugin-specific roles from user's role list for main dashboard display
  - **Purpose**: Ensures plugin-specific roles only appear in their respective plugin admin panels, not in main dashboard
  - Used by `users.py` and `roles.py` endpoints

---

### Static Files (`/backend/static/js/`)

**Purpose**: Static files served by the backend (accessible via HTTP at `/static/js/`).

- **`modern-userspice-auth.js`**: 
  - **External authentication library** for use by external websites
  - Standalone JavaScript library (no dependencies, works in any browser)
  - **Key functions**:
    - `securePage(options)`: Protects a page, redirects to login if not authenticated
      - Checks for access token in localStorage
      - Validates token with backend
      - Calls `onSuccess(userData)` callback if authenticated
      - Redirects to login page if not authenticated
    - `login(email, password)`: Authenticates user with backend
      - Makes POST request to `/api/v1/auth/login`
      - Stores tokens in localStorage
      - Returns user data
    - `logout()`: Clears tokens and logs out user
    - `isLoggedIn()`: Checks if user is authenticated
    - `getCurrentUser()`: Gets current user data from token
    - `requireRole(roleName)`: Checks if user has specific role
    - `configure(config)`: Configures base URL and login page
      - Allows external websites to set their backend URL
      - Allows setting custom login page URL
  - **Token management**: Stores access_token and refresh_token in localStorage
  - **API requests**: Makes authenticated requests with Bearer token
  - **Configurable**: Base URL and login page can be configured for external websites
  - Used by external applications to integrate authentication

---

### Scripts (Temporary/Migration Scripts)

These are one-time or migration scripts, not part of the core application:

- **`assign_clinical_system_roles.py`**: One-time script to assign clinical system roles to existing users
- **`migrate_clinical_trials.py`**: Migration script for clinical trials data
- **`migrate_role_plugin_names.py`**: Migration script to add `plugin_name` field to existing roles
- **`populate_clinical_data.py`**: Script to populate sample clinical trial data for testing
- **`populate_subjects.py`**: Script to populate sample subject data for testing

---

## Frontend (`/frontend/`)

**Purpose**: React + Vite frontend application providing the user interface.

### Configuration Files
- **`package.json`**: Node.js dependencies, npm scripts, project metadata. Lists all React, Vite, Tailwind, and other dependencies.

- **`package-lock.json`**: Locked dependency versions for reproducible builds. Ensures all developers use same package versions.

- **`vite.config.js`**: Vite build tool configuration:
  - Dev server settings (port 5173)
  - Build options
  - Path aliases (`@/` for `src/`)
  - Proxy configuration for API requests

- **`tailwind.config.js`**: Tailwind CSS configuration:
  - Theme customization (colors, fonts, spacing)
  - Custom utilities
  - Content paths for purging unused CSS

- **`postcss.config.js`**: PostCSS configuration for processing Tailwind CSS

- **`Dockerfile`**: Docker container configuration for frontend deployment

- **`index.html`**: HTML entry point that loads the React application via `<div id="root">`

---

### Entry Points

- **`src/main.jsx`**: 
  - React application entry point
  - Renders the root App component using `ReactDOM.createRoot()`
  - Sets up React Router (`BrowserRouter`) for client-side routing
  - Imports global CSS styles
  - React StrictMode for development warnings and checks

- **`src/App.jsx`**: 
  - Main application component
  - Sets up routing structure using React Router
  - Wraps app with `AuthProvider` for authentication state management
  - Loads plugins using `usePlugins()` hook (fetches plugin metadata)
  - Wraps with `PluginProviderLoader` to load plugin React contexts
  - Generates routes dynamically using `PluginLoader` component
  - Defines core routes:
    - `/`: Dashboard page
    - `/dashboard`: Dashboard page (alias)
    - `/users`: Users management page
    - `/roles`: Roles management page
    - `/settings`: Settings page
    - `/login`: Login page (public)
  - Handles loading states (shows spinner while loading)
  - Error handling
  - Provides layout wrapper with Navbar for protected routes

---

### Pages (`/frontend/src/pages/`)

**Purpose**: Main application page components. Each page is a full-screen component.

- **`LoginPage.jsx`**: 
  - User login and registration page
  - Authentication form with email and password fields
  - Toggle between login and registration modes
  - Handles login API call: `POST /api/v1/auth/login`
  - Handles registration API call: `POST /api/v1/auth/register`
  - Stores tokens in localStorage on success
  - Displays error messages for failed authentication
  - Redirects to dashboard on successful login
  - Uses `apiService` from `services/api.js`

- **`DashboardPage.jsx`**: 
  - Main dashboard/home page
  - Displays stats cards:
    - Total users count
    - Total roles count
    - Active plugins count
    - Other metrics
  - Shows available plugins with links
  - User welcome information
  - Quick access to common features
  - Fetches dashboard data on mount

- **`UsersPage.jsx`**: 
  - User management interface
  - Lists all users in a table with columns:
    - Username, Email, Roles, Status, Created date, Actions
  - **Create user**: Modal form to create new user
  - **Edit user**: Modal form to edit existing user
  - **Delete user**: Confirmation dialog and deletion
  - **Assign roles**: Modal to assign/remove roles from user
  - **Important**: Filters out plugin-specific roles when displaying user roles
    - Only shows core system roles in the main dashboard
    - Plugin roles are managed in their respective plugin admin panels
  - User search and filtering functionality
  - Uses `apiService.getUsers()`, `apiService.createUser()`, etc.

- **`RolesPage.jsx`**: 
  - Role management interface
  - Lists all roles in card layout
  - Each role card shows:
    - Role name and description
    - Number of users with this role
    - Permissions list
    - Edit and delete buttons
  - **Create role**: Modal form to create new role
  - **Edit role**: Modal form to edit role and manage permissions
  - **Delete role**: Confirmation and deletion
  - **Permission management**: Checkbox list to assign/remove permissions
  - **Important**: Filters out plugin-specific roles
    - Only shows core system roles (`plugin_name IS NULL`)
    - Plugin roles are managed in their respective plugin admin panels
  - Uses `apiService.getRoles()`, `apiService.createRole()`, etc.

- **`SettingsPage.jsx`**: 
  - User settings page
  - Profile management (update username, email, full name)
  - Password change form
  - User preferences
  - Account information display

---

### Components (`/frontend/src/components/`)

**Purpose**: Reusable React components used throughout the application.

#### Common Components (`/components/common/`)

- **`Navbar.jsx`**: 
  - Top navigation bar component
  - Displays user menu with:
    - User name and email
    - Logout button
  - Plugin menu integration (shows plugin links)
  - User profile display
  - Responsive navigation (mobile-friendly)
  - Uses `useAuth()` hook to get current user

- **`Sidebar.jsx`**: 
  - Main sidebar navigation component
  - Core navigation links:
    - Dashboard
    - Users
    - Roles
    - Settings
  - Plugin menu items (dynamically loaded from plugins)
  - Active route highlighting (shows which page is current)
  - Collapsible sidebar support
  - Uses React Router's `useLocation()` to detect active route

- **`ProtectedRoute.jsx`**: 
  - Route protection wrapper component
  - Checks if user is authenticated using `useAuth()` hook
  - Redirects to `/login` if not authenticated
  - Wraps protected routes in the routing structure
  - Shows loading spinner while checking authentication

#### Plugin Components (`/components/plugins/`)

- **`PluginLoader.jsx`**: 
  - **Core of frontend dynamic plugin component loading**
  - **Component Discovery**: Uses Vite's `import.meta.glob()` to automatically discover all plugin components:
    ```javascript
    const pluginComponentModules = import.meta.glob(
        '@plugins/*/frontend/components/*.jsx',
        { eager: false, import: 'default' }
    )
    ```
    - Scans plugin directories at build time and creates import map
    - Each entry: `path → async import function`
    - Uses `eager: false` for code splitting (loads only when route is accessed)
  - **Component Map Building**:
    - Extracts plugin name and component name from file paths using regex:
      ```javascript
      const match = path.match(/(?:@plugins\/|.*\/plugins\/)([^/]+)\/frontend\/components\/([^/]+)\.jsx$/)
      // Example: 'plugins/clinical/frontend/components/ClinicalDashboard.jsx'
      // Extracts: pluginName='clinical', componentFileName='ClinicalDashboard'
      ```
    - Normalizes component names (removes prefixes like "Clinical", maps to standard names):
      - `ClinicalDashboard.jsx` → `Dashboard`
      - `ClinicalAdminPage.jsx` → `AdminPage`
      - `ClinicalLayout.jsx` → `Layout`
    - Creates lazy-loaded React components:
      ```javascript
      pluginComponentMap[pluginName][normalizedComponentName] = lazy(() => 
          importFn().then(module => {
              const Component = module.default || module[componentName]
              return { default: Component }
          })
      )
      ```
    - Builds nested map: `{ pluginName: { ComponentName: lazy(Component) } }`
    - Handles errors by returning fallback error components
  - **Dynamic Component Rendering**:
    - Receives `pluginName` and `componentName` as props (from route configuration)
    - Looks up component in the pre-built map: `pluginComponentMap[pluginName][componentName]`
    - Falls back to `Layout` or `Dashboard` if requested component not found
    - Wraps component in `Suspense` for loading states
    - Wraps in `ErrorBoundary` for error handling
    - Renders the lazy-loaded component when route is accessed
  - **Used in App.jsx Route Generation**:
    - Plugin routes are created dynamically from plugin metadata:
      ```javascript
      {plugins.map((plugin) => {
          return plugin.menu.items.map((item) => (
              <Route
                  path={item.path}
                  element={<PluginLoader pluginName={pluginName} componentName={componentName} />}
              />
          ))
      })}
      ```
    - Each route lazily loads its component when the route is accessed
    - Components can use plugin contexts (from PluginProviderLoader) via hooks

- **`PluginProviderLoader.jsx`**: 
  - **Dynamic Provider Discovery**: Uses Vite's `import.meta.glob()` to automatically discover plugin providers:
    ```javascript
    const pluginProviderModules = import.meta.glob([
        '@plugins/*/frontend/providers/*.jsx',
        '@plugins/*/frontend/components/*Provider*.jsx'
    ], { eager: false, import: 'default' })
    ```
    - Scans all plugin directories at build time (not runtime)
    - Creates a map of module paths to import functions
    - Uses `eager: false` for lazy loading (imports only when needed)
  - **Provider Map Building**:
    - Extracts plugin name from file path using regex: `/(?:@plugins\/|.*\/plugins\/)([^/]+)\/.+\.jsx$/`
    - Creates lazy-loaded React components for each provider using `React.lazy()`
    - Maps plugin names to their provider components: `{ pluginName: lazy(() => importFn()) }`
    - Handles import errors gracefully by returning a no-op provider
  - **Dynamic Provider Nesting**:
    - Receives `plugins` array from `usePlugins()` hook (contains plugin metadata from backend)
    - Matches requested plugins with discovered providers from the map
    - Creates nested provider structure by reversing the array and wrapping children:
      ```javascript
      providers.reverse().forEach(({ Provider, name }) => {
          wrappedChildren = (
              <Suspense fallback={<>{wrappedChildren}</>}>
                  <Provider>{wrappedChildren}</Provider>
              </Suspense>
          )
      })
      ```
    - Uses `Suspense` boundaries for each lazy-loaded provider
    - Returns deeply nested provider structure (outermost to innermost)
  - **Usage in App.jsx**:
    - Wraps all routes: `<PluginProviderLoader plugins={plugins}>{children}</PluginProviderLoader>`
    - All plugin components can now access their contexts via hooks (e.g., `useClinicalTrial()`)
    - Ensures single context instance shared across all plugin components

---

### Contexts (`/frontend/src/contexts/`)

**Purpose**: React Context providers for global state management. Contexts allow sharing state across components without prop drilling.

- **`AuthContext.jsx`**: 
  - Authentication context provider
  - Manages user authentication state globally
  - Provides `useAuth()` hook for components to access auth state
  - **State**:
    - `user`: Current user object (null if not logged in)
    - `loading`: Loading state
    - `error`: Error state
  - **Functions**:
    - `login(email, password)`: Authenticates user
    - `logout()`: Logs out user, clears tokens
    - `refreshUser()`: Refreshes user data from backend
  - Handles token refresh automatically
  - Stores user information (user object, roles, etc.)
  - Checks authentication status on mount
  - Makes API call to `/api/v1/auth/me` to get current user
  - Used throughout app via `useAuth()` hook

---

### Hooks (`/frontend/src/hooks/`)

**Purpose**: Custom React hooks for reusable logic. Hooks encapsulate stateful logic that can be shared across components.

- **`usePlugins.js`**: 
  - Custom hook to fetch plugin metadata
  - Makes API call to `GET /api/v1/plugins/` endpoint
  - Returns:
    - `plugins`: Array of plugin metadata
    - `loading`: Loading state
    - `error`: Error state
  - Used by `App.jsx` to load plugin information
  - Handles API errors and loading states
  - Caches plugin data
  - Fetches on component mount

---

### Services (`/frontend/src/services/`)

**Purpose**: API service layer for backend communication. Centralizes all API calls.

- **`api.js`**: 
  - Centralized API service
  - Creates Axios-like interface using native `fetch()`
  - **Configuration**:
    - Base URL: `http://localhost:8000` (configurable via env)
    - Timeout: 10 seconds default
  - **Request interceptors**: 
    - Adds authentication token to headers (`Authorization: Bearer {token}`)
    - Reads token from localStorage
  - **Response interceptors**: 
    - Handles token refresh on 401 errors
    - Error handling and logging
    - Parses JSON responses
  - **HTTP methods**:
    - `get(endpoint)`: GET request
    - `post(endpoint, data)`: POST request
    - `put(endpoint, data)`: PUT request
    - `delete(endpoint)`: DELETE request
    - `patch(endpoint, data)`: PATCH request
  - **Convenience methods**:
    - `getUsers()`: Get all users
    - `getRoles()`: Get all roles
    - `createUser(userData)`: Create user
    - `createRole(roleData)`: Create role
    - `assignRole(userId, roleId)`: Assign role to user
    - `getAllPermissions()`: Get all permissions
    - And many more...
  - **Token management**:
    - `setToken(token)`: Stores token in localStorage and instance
    - `getHeaders()`: Returns headers with auth token
  - **Error handling**: Catches and formats API errors
  - Used throughout frontend for all API calls

---

### Other Frontend Directories

- **`src/index.css`**: Global CSS styles, Tailwind CSS directives (`@tailwind base`, `@tailwind components`, `@tailwind utilities`)

- **`src/routes/`**: Empty directory (routes are defined in `App.jsx`)

- **`src/store/`**: Empty directory (using React Context API instead of Redux for state management)

- **`src/types/`**: Empty directory (using JavaScript, not TypeScript - can add JSDoc types here)

- **`src/utils/`**: Empty directory (utility functions can be added here, e.g., formatters, validators)

---

## Plugins (`/plugins/`)

**Purpose**: Directory containing all dynamic plugins. Each plugin is a self-contained module with backend (FastAPI routes) and/or frontend (React components).

**Plugin Discovery**: Plugins are automatically discovered by scanning this directory - no configuration needed. Just create a folder with `backend/` and/or `frontend/` subdirectories.

**Plugin Naming**: Plugin name = directory name (e.g., `clinical/` → plugin name "clinical")

---

### Clinical Plugin (`/plugins/clinical/`)

**Purpose**: Clinical Trials plugin - manages clinical trials, subjects (case IDs), and user trial assignments with role-based access control.

#### Backend (`/plugins/clinical/backend/`)

- **`__init__.py`**: 
  - Plugin entry point
  - Exports `router` for plugin loader to register with FastAPI
  - Exports models (ClinicalTrial, ClinicalSubject, UserTrialRole) for database registration
  - Exports `init_clinical_plugin()` function called during startup
  - Defines `PLUGIN_METADATA` dictionary:
    ```python
    {
        "name": "clinical",
        "display_name": "Clinical Trials",
        "version": "1.0.0",
        "icon": "🏥",
        "custom_routes": [
            {
                "label": "Clinical Admin",
                "path": "/clinical/admin",
                "icon": "⚙️",
                "permission": "clinical.trials.admin",
                "component_name": "AdminPage"
            }
        ]
    }
    ```
  - Exports `get_plugin_metadata()` function
  - All exports are used by `plugin_loader.py` to integrate the plugin

- **`routes.py`**: 
  - FastAPI route handlers for clinical plugin
  - All routes prefixed with `/plugins/clinical/`
  - **Trial endpoints**:
    - `GET /plugins/clinical/trials`: List all trials (with filtering)
    - `POST /plugins/clinical/trials`: Create new trial
    - `GET /plugins/clinical/trials/{id}`: Get trial details
    - `PUT /plugins/clinical/trials/{id}`: Update trial
    - `DELETE /plugins/clinical/trials/{id}`: Delete trial
  - **Subject endpoints**:
    - `GET /plugins/clinical/trials/{id}/subjects`: List subjects for trial
    - `POST /plugins/clinical/trials/{id}/subjects`: Create subject (case ID)
    - `PUT /plugins/clinical/trials/{id}/subjects/{subject_id}`: Update subject
    - `DELETE /plugins/clinical/trials/{id}/subjects/{subject_id}`: Delete subject
  - **User assignment endpoints**:
    - `GET /plugins/clinical/trials/{id}/users`: List user assignments for trial
    - `POST /plugins/clinical/trials/{id}/users`: Assign user to trial with role
    - `DELETE /plugins/clinical/trials/{id}/users/{user_id}`: Remove user from trial
  - Handles CRUD operations for trials and subjects
  - User trial role assignment logic
  - Permission checks (requires `clinical.*` permissions)
  - Uses Pydantic schemas for request/response validation

- **`models.py`**: 
  - SQLAlchemy database models for clinical plugin
  - All models inherit from `Base` (from `core.db`)
  - **`ClinicalTrial` model**:
    - Fields: `id`, `trial_id` (unique identifier), `title`, `description`, `status`, `location`, `start_date`, `end_date`, `enrollment_start_date`, `enrollment_end_date`, `protocol_number`, `nct_number`, `notes`, `is_active`, `created_at`, `updated_at`
    - Table name: `clinical_trials`
  - **`ClinicalSubject` model**:
    - Fields: `id`, `subject_id` (case ID), `trial_id` (foreign key), `status`, `enrollment_date`, `notes`, `created_at`
    - Relationship: `trial` (many-to-one with ClinicalTrial)
    - Table name: `clinical_subjects`
  - **`UserTrialRole` model**:
    - Fields: `id`, `user_id` (foreign key), `trial_id` (foreign key), `role` (enum), `created_at`
    - Relationships: `user` (many-to-one), `trial` (many-to-one)
    - Table name: `user_trial_roles`
  - **Enums**:
    - `TrialStatus`: planning, recruiting, active, completed, terminated
    - `SubjectStatus`: screening, enrolled, active, completed, withdrawn
    - `UserTrialRole`: PRINCIPAL_INVESTIGATOR, CLINICAL_COORDINATOR, DATA_ANALYST, MONITOR, DATA_COORDINATOR, RESEARCH_ASSISTANT

- **`schemas.py`**: 
  - Pydantic schemas for request/response validation
  - **Trial schemas**:
    - `TrialCreate`: Schema for creating trials (required fields, validation)
    - `TrialResponse`: Schema for API responses (includes all fields)
    - `TrialUpdate`: Schema for updating trials (all fields optional)
  - **Subject schemas**:
    - `SubjectCreate`: Schema for creating subjects
    - `SubjectResponse`: Schema for API responses
    - `SubjectUpdate`: Schema for updating subjects
  - **User trial role schemas**:
    - `UserTrialRoleCreate`: Schema for assigning users to trials
    - `UserTrialRoleResponse`: Schema for API responses

- **`permissions.py`**: 
  - Permission and role initialization
  - Defines **system roles** (global, capability-based):
    - `clinical_admin`: Full access to all trials and system management
      - Permissions: `clinical.access`, `clinical.trials.*`, `clinical.trials.admin`, `clinical.user_trials.read_all`
    - `clinical_viewer`: Read-only access to all clinical trials
      - Permissions: `clinical.access`, `clinical.trials.read`, `clinical.user_trials.read_all`
  - Defines **permissions**:
    - `clinical.access`: Access to clinical module
    - `clinical.trials.create`: Create trials
    - `clinical.trials.read`: Read trials
    - `clinical.trials.update`: Update trials
    - `clinical.trials.delete`: Delete trials
    - `clinical.trials.manage`: Manage trials
    - `clinical.trials.admin`: Admin panel access
    - `clinical.trials.manage_users`: Manage user assignments
    - `clinical.user_trials.read_all`: Read all user assignments
  - **`init_clinical_plugin(db)` function**:
    - Called during backend startup in `main.py`
    - Creates permissions in database if they don't exist
    - Creates system roles in database if they don't exist
    - Assigns permissions to roles
    - Sets `plugin_name='clinical'` for plugin roles
  - **Note**: Trial-specific roles (Principal Investigator, etc.) are NOT system roles - they are assigned per-trial

#### Frontend (`/plugins/clinical/frontend/`)

- **`components/ClinicalAdminPage.jsx`**: 
  - Admin panel for clinical trials (large component ~3000 lines)
  - Only accessible to users with `clinical_admin` system role
  - **Four tabs**:
    1. **Trials Management**:
       - Lists all clinical trials in cards
       - Create/edit/delete trials
       - Trial form with all fields (title, description, status, dates, etc.)
       - Trial filtering and search
    2. **Subjects / Case IDs**:
       - Manage subjects for selected trial
       - Create/edit/delete subjects (case IDs)
       - Subject table with status filtering
       - Trial selector dropdown
    3. **Trial Assignments**:
       - Assign users to trials with roles
       - List all user-trial-role assignments
       - Create/edit/delete assignments
       - Role selector (Principal Investigator, Coordinator, etc.)
    4. **System Roles**:
       - Manage clinical system roles (clinical_admin, clinical_viewer)
       - Create/edit/delete roles
       - Manage role permissions
       - Shows permissions for each role
  - Modal interfaces for create/edit operations
  - Forms with validation
  - Uses `apiService` for API calls
  - Filters and displays data

- **`components/ClinicalDashboard.jsx`**: 
  - Main dashboard for clinical plugin
  - Role-based view that changes based on selected trial and user's role:
    - **Principal Investigator**: Sees all trials they manage, all subjects
    - **Clinical Coordinator**: Sees assigned trials and subjects, can manage subjects
    - **Data Analyst**: Sees data analysis views, trial statistics
    - **Monitor**: Sees monitoring views, trial progress
    - **Clinical Admin**: Sees all trials (system-wide access)
  - Shows stats:
    - Total trials
    - Active trials
    - Subjects count for selected trial
    - My trials count
  - Displays subjects for selected trial in table
  - Updates based on selected trial/role from sidebar
  - Uses `useClinicalTrial()` hook to get selected trial/role
  - Fetches data based on user's role in selected trial

- **`components/ClinicalLayout.jsx`**: 
  - Layout wrapper for clinical pages
  - Includes `ClinicalSidebar` component
  - Provides consistent layout structure
  - Handles sidebar collapse/expand state
  - Wraps page content

- **`components/ClinicalSidebar.jsx`**: 
  - Sidebar navigation for clinical plugin
  - Shows trial selector dropdown (lists user's available trials)
  - Shows role selector for selected trial (lists user's roles in that trial)
  - Displays user's available trials from `ClinicalTrialContext`
  - Collapsible sidebar with animation
  - Updates `ClinicalTrialContext` when trial/role selection changes
  - Uses `TrialRoleSelector` component

- **`components/TrialRoleSelector.jsx`**: 
  - Component for selecting trial and role
  - Used in `ClinicalSidebar`
  - Dropdown selectors for:
    - Trial selection (from user's available trials)
    - Role selection (from user's roles in selected trial)
  - Updates `ClinicalTrialContext` when selection changes
  - Calls `setSelectedTrial()` from context

- **`contexts/ClinicalTrialContext.jsx`**: 
  - React Context for clinical trial state management
  - Manages selected trial and role globally across clinical plugin
  - Provides `useClinicalTrial()` hook for components
  - **State**:
    - `selectedTrial`: Currently selected trial and role object
    - `userTrials`: List of all trials user has access to
    - `loading`: Loading state
  - **Functions**:
    - `setSelectedTrial(trial, role)`: Sets selected trial and role
    - `loadUserTrials()`: Loads user's trials from API
  - Loads user's trials and roles on mount
  - Used across all clinical plugin components
  - Updates when trial/role selection changes
  - Makes API calls to get user's trial assignments

- **`providers/ClinicalTrialProvider.jsx`**: 
  - React Context Provider wrapper component
  - Exports provider for `PluginProviderLoader` to discover
  - Wraps app children with `ClinicalTrialContext.Provider`
  - Makes context available to all components in the app
  - Used by `PluginProviderLoader` to wrap the entire application

---

### Inventory Plugin (`/plugins/inventory/`)

**Purpose**: Example plugin demonstrating basic plugin structure (minimal implementation for reference).

#### Backend
- **`backend/__init__.py`**: Plugin entry point
- **`backend/routes.py`**: Basic route handlers

#### Frontend
- **`frontend/components/InventoryDashboard.jsx`**: Basic inventory dashboard component

---

## How It All Works Together

### Backend Startup Flow:
1. **`main.py`** starts FastAPI application
2. **Lifespan startup** begins:
   - **Step 1**: `plugin_loader.py` scans `/plugins/` directory for plugin folders
   - **Step 2**: For each plugin:
     - Dynamically imports plugin's `backend/__init__.py` using Python's `importlib`
     - Checks for `router` attribute (FastAPI router)
     - Registers router with FastAPI app with prefix `/plugins/{plugin_name}/`
     - Stores plugin metadata
   - **Step 3**: `init_db()` initializes database:
     - Imports all core models (user, role, tenant)
     - Plugin models are already registered with Base.metadata when plugins were loaded
     - Creates all tables using `Base.metadata.create_all()`
     - Calls `init_default_data()` to create default roles/tenant
   - **Step 4**: For each plugin, calls `init_plugin()` function:
     - Creates permissions in database
     - Creates system roles in database
     - Assigns permissions to roles
     - Sets `plugin_name` for plugin-specific roles
3. API is ready to serve requests from core endpoints and all plugin endpoints

### Frontend Startup Flow:

**Step 1: Application Bootstrap**
- **`main.jsx`** renders **`App.jsx`** as root component
- **`App.jsx`** wraps entire app with `AuthProvider` for authentication state

**Step 2: Plugin Metadata Fetching**
- **`usePlugins()`** hook fetches `GET /api/v1/plugins/` endpoint
- Returns array of plugin metadata objects:
  ```javascript
  [
    {
      name: "clinical",
      display_name: "Clinical Trials",
      routes: [{ path: "/clinical", component_name: "Dashboard" }],
      menu: { items: [...] },
      custom_routes: [...]
    }
  ]
  ```

**Step 3: Provider Discovery (Build Time)**
- **`PluginProviderLoader.jsx`** uses Vite's `import.meta.glob()` at build time:
  - Scans `plugins/*/frontend/providers/*.jsx` files
  - Creates map: `{ "clinical": lazy(() => import(...)) }`
  - Each provider is a lazy-loaded React component
  - This happens when Vite builds the app, not at runtime

**Step 4: Provider Wrapping (Runtime)**
- **`PluginProviderLoader`** receives `plugins` array from `usePlugins()`
- Matches plugin names with discovered providers from the map
- Creates nested provider structure:
  ```jsx
  <ClinicalTrialProvider>
    <InventoryProvider>
      {children}  // All routes and components
    </InventoryProvider>
  </ClinicalTrialProvider>
  ```
- All plugin contexts are now available to any component via hooks

**Step 5: Component Discovery (Build Time)**
- **`PluginLoader.jsx`** uses `import.meta.glob()` at build time:
  - Scans `plugins/*/frontend/components/*.jsx` files
  - Creates nested map:
    ```javascript
    {
      "clinical": {
        "Dashboard": lazy(() => import(...)),
        "AdminPage": lazy(() => import(...)),
        "Layout": lazy(() => import(...))
      }
    }
    ```
  - Normalizes component names (removes prefixes, maps to standard names)

**Step 6: Route Generation (Runtime)**
- **`App.jsx`** maps plugin metadata to React Router routes:
  ```javascript
  {plugins.map((plugin) => {
    return plugin.menu.items.map((item) => (
      <Route
        path={item.path}  // e.g., "/clinical"
        element={
          <PluginLoader 
            pluginName="clinical" 
            componentName="Dashboard" 
          />
        }
      />
    ))
  })}
  ```

**Step 7: Lazy Component Loading (Runtime, On-Demand)**
- When user navigates to a plugin route (e.g., `/clinical`):
  - React Router matches the route
  - Renders `<PluginLoader pluginName="clinical" componentName="Dashboard" />`
  - `PluginLoader` looks up component in pre-built map: `pluginComponentMap["clinical"]["Dashboard"]`
  - `React.lazy()` triggers the actual import (code splitting)
  - `Suspense` shows loading state during import
  - Component renders once loaded
  - Component can use plugin contexts (from Step 4) via hooks like `useClinicalTrial()`

**Key Points:**
- **Build Time**: Vite's `import.meta.glob()` discovers all plugin files and creates import maps
- **Runtime**: Components are lazy-loaded only when their routes are accessed (code splitting)
- **No Manual Registration**: Plugins are automatically discovered - just add files to `plugins/` folder
- **Context Isolation**: Each plugin can provide its own React Context for state management
- **Error Handling**: Graceful fallbacks if plugins/components fail to load

### Plugin Integration:
1. **Backend**: Plugin registers routes with prefix `/plugins/{plugin_name}/`
2. **Backend**: Plugin models are automatically included in database initialization (registered with Base.metadata)
3. **Backend**: Plugin's `init_plugin()` function creates permissions and roles in database
4. **Frontend**: Plugin components are discovered via glob patterns (`import.meta.glob()`)
5. **Frontend**: Plugin providers wrap the app to provide React contexts
6. **Frontend**: Routes are generated from plugin metadata (from backend API)
7. **Result**: Plugin is fully integrated without any code changes to core application

### Key Innovation: 
**100% Dynamic Plugin System** - Plugins are discovered, loaded, and integrated automatically. To add a plugin, just create a folder in `/plugins/` following the conventions. To remove a plugin, just delete the folder. No core code changes needed!

---

## Key Conventions

### Backend Plugin Conventions:
- Plugin directory name = plugin name (e.g., `clinical/` → plugin name "clinical")
- Must have `backend/__init__.py` that exports `router` (FastAPI router)
- Can export `init_plugin()` or `init_{plugin}_plugin()` function
- Can define `PLUGIN_METADATA` dictionary or `get_plugin_metadata()` function
- Models must inherit from `Base` (from `core.db`) to be registered
- Routes should use plugin-specific prefix (handled automatically by plugin loader)

### Frontend Plugin Conventions:
- Must have `frontend/components/` directory
- Component files should match route component names (e.g., "Dashboard" → `Dashboard.jsx`)
- Can have `frontend/providers/` for React Context providers
- Providers should export a component that wraps children with context
- Components should use plugin's context hooks for state management
- Components are discovered via glob patterns, no manual registration needed

---

## Summary

**Backend**: FastAPI application with dynamic plugin loading, SQLAlchemy database management, JWT authentication, and RESTful API endpoints. Plugins are discovered via filesystem scanning and loaded using Python's `importlib`.

**Frontend**: React + Vite application with dynamic plugin component loading, route generation, React Context providers, and Tailwind CSS styling. Plugins are discovered via Vite's `import.meta.glob()` and integrated automatically.

**Plugins**: Self-contained modules with backend (FastAPI routes/models) and frontend (React components/contexts) that integrate seamlessly through automatic discovery. No core code changes needed to add or remove plugins.

**Key Innovation**: **100% Dynamic Plugin System** - Plugins are discovered, loaded, and integrated automatically without any code changes to core application. The system uses filesystem scanning (backend) and glob patterns (frontend) to discover plugins at runtime.
