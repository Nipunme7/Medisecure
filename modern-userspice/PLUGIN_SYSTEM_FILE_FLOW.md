# Plugin System: File-by-File Flow

## 🎯 **Complete Application Flow: Which Files Do What**

This document maps every key step to the exact files and folders, following the actual flow of how the application works.

---

## 🚀 **PHASE 1: Backend Startup**

### Step 1: Application Entry Point

**File:** `backend/main.py`

**What It Does:**
- Entry point for FastAPI application
- Sets up CORS, middleware
- Defines application lifespan (startup/shutdown)

**Key Code Section:**
```python
@asynccontextmanager
async def lifespan(app: FastAPI):
    # STARTUP SEQUENCE HAPPENS HERE
    ...
    
app = FastAPI(lifespan=lifespan)
```

**Location in Flow:** **FIRST** - Application starts here

---

### Step 2: Load Plugins (Backend Discovery)

**File:** `backend/main.py` → Line 23-24

**What It Does:**
- Calls `load_plugins()` to discover all plugins

**Key Code:**
```python
from core.plugin_loader import load_plugins, get_plugin_manager
load_plugins()  # LINE 24
```

**Then Executes:** `backend/core/plugin_loader.py`

---

### Step 3: Scan Plugins Directory

**File:** `backend/core/plugin_loader.py` → Lines 27-39

**What It Does:**
- Scans `plugins/` directory for plugin folders
- Iterates through each directory

**Key Code:**
```python
def load_plugins(self):
    current_dir = Path(__file__).parent.parent.parent  # Go to project root
    plugins_dir = current_dir / "plugins"  # plugins/ directory
    
    for plugin_dir in plugins_dir.iterdir():  # LINE 37
        if plugin_dir.is_dir() and not plugin_dir.name.startswith("."):
            self.load_plugin(plugin_dir.name)  # LINE 39 - Dynamic name!
```

**Files Scanned:**
- `plugins/clinical/`
- `plugins/inventory/`
- Any other plugin directories

---

### Step 4: Load Individual Plugin

**File:** `backend/core/plugin_loader.py` → Lines 41-81

**What It Does:**
- Attempts to import plugin backend module
- Checks if frontend module exists
- Registers plugin if successful

**Key Code:**
```python
def load_plugin(self, plugin_name: str):  # plugin_name = "clinical"
    plugin_path = f"plugins.{plugin_name}"  # "plugins.clinical"
    backend_path = f"{plugin_path}.backend"  # "plugins.clinical.backend"
    
    # Check if module exists (LINE 50)
    if self._plugin_module_exists(backend_path):
        backend_module = importlib.import_module(backend_path)  # LINE 52
        self._register_backend_plugin(plugin_name, backend_module)  # LINE 53
```

**What Gets Imported:**
- `plugins/clinical/backend/__init__.py` ← This file is imported
- Which imports from: `routes.py`, `models.py`, `permissions.py`

---

### Step 5: Check Module Existence

**File:** `backend/core/plugin_loader.py` → Lines 83-89

**What It Does:**
- Safely checks if Python module can be imported
- Returns False if module doesn't exist (graceful failure)

**Key Code:**
```python
def _plugin_module_exists(self, module_path: str) -> bool:
    try:
        importlib.import_module(module_path)  # Try import
        return True
    except ImportError:
        return False  # Graceful failure
```

---

### Step 6: Register Backend Plugin

**File:** `backend/core/plugin_loader.py` → Lines 91-105

**What It Does:**
- Stores plugin information
- Extracts and stores router for later registration

**Key Code:**
```python
def _register_backend_plugin(self, plugin_name: str, module: Any):
    self.plugins[plugin_name] = {
        "name": plugin_name,
        "backend_module": module,  # The imported module
        "type": "backend"
    }
    
    # Check if router exists (LINE 100)
    if hasattr(module, "router"):
        self.plugin_routes.append({
            "plugin": plugin_name,
            "router": module.router,  # FastAPI router from plugin
            "prefix": f"/plugins/{plugin_name}"  # "/plugins/clinical"
        })
```

**Plugin File That Provides Router:**
- `plugins/clinical/backend/__init__.py` exports `router`
- Which comes from: `plugins/clinical/backend/routes.py`

---

### Step 7: Register Plugin Routes with FastAPI

**File:** `backend/main.py` → Lines 26-35

**What It Does:**
- Takes stored routes from PluginManager
- Registers them with FastAPI app

**Key Code:**
```python
# STEP 2: Register plugin routes (LINE 27)
plugin_manager = get_plugin_manager()
for plugin_route in plugin_manager.get_plugin_routes():  # LINE 29
    app.include_router(
        plugin_route['router'],  # The router from plugin
        prefix=plugin_route['prefix'],  # "/plugins/clinical"
        tags=[f"plugin-{plugin_route['plugin']}"]  # "plugin-clinical"
    )
```

**Result:**
- Route `/plugins/clinical/health` becomes available
- Route `/plugins/clinical/trials` becomes available
- All routes from `plugins/clinical/backend/routes.py` are registered

---

### Step 8: Initialize Database (Register Plugin Models)

**File:** `backend/core/db.py` → Lines 41-75

**What It Does:**
- Creates all database tables
- Plugin models are already registered from Step 4

**Key Code:**
```python
async def init_db():
    # Import core models (LINE 45)
    from models import user, role, tenant
    
    # Plugin models already registered (imported during plugin load)
    # Create all tables (core + plugins) (LINE 51)
    Base.metadata.create_all(bind=engine)
```

**How Plugin Models Get Registered:**
- When `importlib.import_module("plugins.clinical.backend")` runs
- It imports `plugins/clinical/backend/models.py`
- Which contains: `class ClinicalTrial(Base): ...`
- SQLAlchemy auto-registers with `Base.metadata` on class definition

**Plugin Model File:**
- `plugins/clinical/backend/models.py`
- Contains: `ClinicalTrial`, `ClinicalSubject`, `UserTrialRole` models

---

### Step 9: Initialize Plugin Permissions

**File:** `backend/main.py` → Lines 41-96

**What It Does:**
- Calls each plugin's initialization function
- Creates permissions and roles in database

**Key Code:**
```python
# STEP 4: Initialize plugin permissions (LINE 42)
plugin_manager = get_plugin_manager()
for plugin_name in plugin_manager.list_plugins():  # LINE 48
    plugin = plugin_manager.get_plugin(plugin_name)
    backend_module = plugin['backend_module']
    
    # Try to find init function (LINES 54-68)
    if hasattr(backend_module, f'init_{plugin_name}_plugin'):
        init_function = getattr(backend_module, f'init_{plugin_name}_plugin')
    elif hasattr(backend_module, 'permissions'):
        permissions_module = import_module(f'plugins.{plugin_name}.backend.permissions')
        init_function = getattr(permissions_module, f'init_{plugin_name}_plugin')
    
    # Call init function (LINE 79)
    if init_function:
        init_function(db)
```

**Plugin File That Gets Called:**
- `plugins/clinical/backend/permissions.py`
- Function: `init_clinical_plugin(db)`
- Creates: Permissions and roles in database

---

### Step 10: Plugin Metadata API Endpoint

**File:** `backend/api/v1/endpoints/plugins.py` → Lines 32-107

**What It Does:**
- Provides API endpoint for frontend to discover plugins
- Returns plugin metadata (routes, menu items, etc.)

**Key Code:**
```python
@router.get("/", response_model=List[PluginMetadata])  # LINE 32
async def get_plugins():
    plugin_manager = get_plugin_manager()
    plugins_metadata = []
    
    for plugin_name in plugin_manager.list_plugins():  # LINE 38
        plugin = plugin_manager.get_plugin(plugin_name)
        # ... builds metadata ...
        plugins_metadata.append(PluginMetadata(...))
    
    return plugins_metadata  # LINE 107
```

**API Route:**
- `GET /api/v1/plugins`
- Called by frontend to discover available plugins

---

## 🎨 **PHASE 2: Frontend Startup**

### Step 11: Frontend Entry Point

**File:** `frontend/src/main.jsx`

**What It Does:**
- React application entry point
- Renders App component

**Key Code:**
```jsx
ReactDOM.createRoot(document.getElementById('root')).render(<App />)
```

**Then Renders:** `frontend/src/App.jsx`

---

### Step 12: App Component Initialization

**File:** `frontend/src/App.jsx` → Lines 159-167

**What It Does:**
- Wraps app with AuthProvider
- Renders AppContent

**Key Code:**
```jsx
function App() {
    return (
        <AuthProvider>
            <AppContent />
        </AuthProvider>
    )
}
```

**Then Renders:** `frontend/src/App.jsx` → `AppContent` component

---

### Step 13: Fetch Plugin Metadata

**File:** `frontend/src/hooks/usePlugins.js`

**What It Does:**
- Fetches plugin list from backend API
- Provides plugins to components

**Key Code:**
```javascript
export function usePlugins() {
    const [plugins, setPlugins] = useState([])
    
    useEffect(() => {
        // Fetches: GET /api/v1/plugins
        const fetchPlugins = async () => {
            const data = await apiService.get('/api/v1/plugins')
            setPlugins(data)  // Store plugin metadata
        }
        fetchPlugins()
    }, [])
    
    return { plugins, loading }
}
```

**Called By:** `frontend/src/App.jsx` → Line 21

**API Called:**
- `GET http://localhost:8000/api/v1/plugins`
- Returns: List of PluginMetadata objects

---

### Step 14: Discover Plugin Components (Vite Glob)

**File:** `frontend/src/components/plugins/PluginLoader.jsx` → Lines 17-32

**What It Does:**
- Uses Vite's glob patterns to discover all plugin components
- Creates lazy import functions for each component

**Key Code:**
```javascript
// Auto-discover all plugin components (LINE 17)
const pluginComponentModulesAlias = import.meta.glob(
    '@plugins/*/frontend/components/*.jsx',
    { eager: false, import: 'default' }
)

// Fallback: relative path (LINE 24)
const pluginComponentModulesRel = import.meta.glob(
    '../../../../plugins/*/frontend/components/*.jsx',
    { eager: false, import: 'default' }
)

// Use whichever found modules (LINE 30)
const pluginComponentModules = Object.keys(pluginComponentModulesAlias).length > 0
    ? pluginComponentModulesAlias
    : pluginComponentModulesRel
```

**Files Discovered:**
- `plugins/clinical/frontend/components/ClinicalDashboard.jsx`
- `plugins/clinical/frontend/components/ClinicalAdminPage.jsx`
- `plugins/inventory/frontend/components/InventoryDashboard.jsx`
- All `.jsx` files in any plugin's `components/` folder

**When This Runs:**
- At **build time** (Vite scans filesystem)
- Results cached until dev server restart

---

### Step 15: Build Component Map

**File:** `frontend/src/components/plugins/PluginLoader.jsx` → Lines 49-130

**What It Does:**
- Extracts plugin name and component name from file paths
- Creates lazy-loaded component map

**Key Code:**
```javascript
// Build component map from discovered modules (LINE 46)
const pluginComponentMap = {}

for (const [path, importFn] of Object.entries(pluginComponentModules)) {
    // Extract: plugins/{pluginName}/components/{ComponentName}.jsx
    const match = path.match(/(?:@plugins\/|.*\/plugins\/)([^/]+)\/frontend\/components\/([^/]+)\.jsx$/)  // LINE 53
    
    if (match) {
        const [, pluginName, componentFileName] = match
        
        // Normalize component name (LINES 66-81)
        let normalizedComponentName = componentFileName
        if (componentFileName.includes('Layout')) normalizedComponentName = 'Layout'
        else if (componentFileName.includes('Dashboard')) normalizedComponentName = 'Dashboard'
        else if (componentFileName.includes('AdminPage')) normalizedComponentName = 'AdminPage'
        
        // Create lazy component (LINE 87)
        pluginComponentMap[pluginName][normalizedComponentName] = lazy(() => importFn())
    }
}
```

**Result:**
```javascript
pluginComponentMap = {
    "clinical": {
        "Dashboard": lazy(() => import(".../ClinicalDashboard.jsx")),
        "AdminPage": lazy(() => import(".../ClinicalAdminPage.jsx")),
        "Layout": lazy(() => import(".../ClinicalLayout.jsx"))
    },
    "inventory": {
        "Dashboard": lazy(() => import(".../InventoryDashboard.jsx"))
    }
}
```

---

### Step 16: Discover Plugin Providers

**File:** `frontend/src/components/plugins/PluginProviderLoader.jsx` → Lines 11-71

**What It Does:**
- Discovers plugin provider components
- Creates lazy-loaded provider map

**Key Code:**
```javascript
// Auto-discover plugin providers (LINE 11)
const pluginProviderModules = import.meta.glob([
    '@plugins/*/frontend/providers/*.jsx',
    '@plugins/*/frontend/components/*Provider*.jsx'
], { eager: false, import: 'default' })

// Build provider map (LINES 44-71)
for (const [path, importFn] of Object.entries(pluginProviderModules)) {
    const match = path.match(/(?:@plugins\/|.*\/plugins\/)([^/]+)\/.+\.jsx$/)
    if (match) {
        const [, pluginName] = match
        pluginProviderMap[pluginName] = lazy(() => importFn())
    }
}
```

**Files Discovered:**
- `plugins/clinical/frontend/providers/ClinicalTrialProvider.jsx`
- Any file matching `*Provider*.jsx` pattern

---

### Step 17: Wrap App with Plugin Providers

**File:** `frontend/src/App.jsx` → Line 65

**What It Does:**
- Wraps routes with PluginProviderLoader
- Which wraps children with all discovered providers

**Key Code:**
```jsx
<PluginProviderLoader plugins={plugins}>  {/* LINE 65 */}
    <Routes>
        {/* Routes here */}
    </Routes>
</PluginProviderLoader>
```

**PluginProviderLoader Implementation:**
**File:** `frontend/src/components/plugins/PluginProviderLoader.jsx` → Lines 78-119

**Key Code:**
```javascript
export function PluginProviderLoader({ plugins = [], children }) {
    return plugins.reduce((acc, plugin) => {
        const Provider = pluginProviderMap[plugin.name]
        if (Provider) {
            return (
                <Suspense fallback={null}>
                    <Provider>{acc}</Provider>
                </Suspense>
            )
        }
        return acc
    }, children)
}
```

**Result:**
```jsx
<ClinicalTrialProvider>
    <InventoryProvider>
        <Routes>
            {/* App routes */}
        </Routes>
    </InventoryProvider>
</ClinicalTrialProvider>
```

---

### Step 18: Generate Dynamic Routes

**File:** `frontend/src/App.jsx` → Lines 119-148

**What It Does:**
- Creates React Router routes for each plugin
- Routes generated from plugin metadata

**Key Code:**
```jsx
{/* Plugin routes - dynamically loaded (LINE 119) */}
{plugins.map((plugin) => {  // plugins from usePlugins hook
    if (plugin.menu && plugin.menu.items) {
        return plugin.menu.items.map((item, idx) => {
            const pathParts = item.path.split('/').filter(Boolean)
            const pluginName = pathParts[0] || plugin.name
            const componentName = item.component_name || 'Layout'
            
            return (
                <Route
                    key={`${plugin.name}-${idx}`}  // LINE 133
                    path={item.path}  // e.g., "/clinical", "/clinical/admin"
                    element={<PluginLoader 
                        pluginName={pluginName} 
                        componentName={componentName} 
                    />}  // LINE 135
                />
            )
        })
    }
    // Fallback: create route from plugin name
    return (
        <Route
            key={plugin.name}
            path={`/${plugin.name}`}  // LINE 144
            element={<PluginLoader pluginName={plugin.name} />}  // LINE 145
        />
    )
})}
```

**Example Routes Created:**
- `/clinical` → `<PluginLoader pluginName="clinical" componentName="Layout" />`
- `/clinical/admin` → `<PluginLoader pluginName="clinical" componentName="AdminPage" />`
- `/inventory` → `<PluginLoader pluginName="inventory" />`

---

## 🔄 **PHASE 3: Runtime - User Navigation**

### Step 19: User Visits Plugin Route

**User Action:** Navigates to `/clinical` in browser

**File:** `frontend/src/components/plugins/PluginLoader.jsx` → Lines 148-304

**What It Does:**
- Receives `pluginName` and `componentName` props
- Looks up component in `pluginComponentMap`
- Renders the component with Suspense

**Key Code:**
```javascript
function PluginLoader({ pluginName, componentName = 'Layout' }) {
    // Get component from map (LINE 154)
    const Component = pluginComponentMap[pluginName]?.[componentName]
    
    if (!Component) {
        return <PluginNotFound pluginName={pluginName} />  // Fallback UI
    }
    
    // Render with Suspense (LINE 162)
    return (
        <Suspense fallback={<Loading />}>
            <Component />
        </Suspense>
    )
}
```

**Component Resolution:**
1. `pluginName = "clinical"`
2. `componentName = "Layout"`
3. Looks up: `pluginComponentMap["clinical"]["Layout"]`
4. Gets: `lazy(() => import(".../ClinicalLayout.jsx"))`
5. React lazy-loads component on first render

**File Loaded:**
- `plugins/clinical/frontend/components/ClinicalLayout.jsx`

---

### Step 20: Plugin Component Renders

**File:** `plugins/clinical/frontend/components/ClinicalLayout.jsx`

**What It Does:**
- Main layout component for clinical plugin
- Renders sidebar and dashboard

**Key Code:**
```jsx
function ClinicalLayout() {
    return (
        <div className="flex min-h-screen">
            <ClinicalSidebar />
            <ClinicalDashboard />
        </div>
    )
}
```

**Uses:**
- `plugins/clinical/frontend/components/ClinicalSidebar.jsx`
- `plugins/clinical/frontend/components/ClinicalDashboard.jsx`
- Provider: `plugins/clinical/frontend/providers/ClinicalTrialProvider.jsx`

---

### Step 21: Plugin Component Makes API Call

**File:** `plugins/clinical/frontend/components/ClinicalDashboard.jsx`

**What It Does:**
- Fetches data from plugin's API endpoints
- Uses plugin context

**Key Code:**
```javascript
import { useClinicalTrial } from '../contexts/ClinicalTrialContext'
import apiService from '../../../../frontend/src/services/api'

function ClinicalDashboard() {
    const { selectedTrial } = useClinicalTrial()
    
    useEffect(() => {
        // Calls plugin API endpoint
        const response = await apiService.get('/plugins/clinical/trials')
        setTrials(response)
    }, [])
}
```

**API Called:**
- `GET /plugins/clinical/trials`
- Handled by: `plugins/clinical/backend/routes.py`

---

### Step 22: Backend Handles Plugin API Request

**File:** `plugins/clinical/backend/routes.py`

**What It Does:**
- Defines FastAPI route handlers for plugin
- Checks permissions
- Returns data

**Key Code:**
```python
@router.get("/trials", response_model=List[TrialResponse])
async def get_trials(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Permission check
    check_permission(current_user, "clinical.trials.read")
    
    # Query database
    trials = db.query(ClinicalTrial).filter(ClinicalTrial.is_active == True).all()
    return trials
```

**Router Registered At:**
- Step 7 in `backend/main.py`
- Prefix: `/plugins/clinical`
- Full route: `/plugins/clinical/trials`

**Model Used:**
- `plugins/clinical/backend/models.py` → `ClinicalTrial` class

---

### Step 23: Plugin Uses Context

**File:** `plugins/clinical/frontend/contexts/ClinicalTrialContext.jsx`

**What It Does:**
- Provides React context for plugin state
- Manages selected trial, user trials, etc.

**Key Code:**
```javascript
export const ClinicalTrialProvider = ({ children }) => {
    const [selectedTrial, setSelectedTrial] = useState(null)
    const [userTrials, setUserTrials] = useState([])
    
    // Load user trials from API
    const loadUserTrials = useCallback(async () => {
        const response = await apiService.get('/plugins/clinical/user-trials')
        setUserTrials(response.trials)
    }, [])
    
    return (
        <ClinicalTrialContext.Provider value={{ selectedTrial, userTrials, ... }}>
            {children}
        </ClinicalTrialContext.Provider>
    )
}
```

**Wrapped By:**
- Step 17: `PluginProviderLoader` wraps app with this provider

**Used By:**
- Step 21: `ClinicalDashboard` uses `useClinicalTrial()` hook

---

## 📁 **Complete File Structure Map**

### Backend Files (Startup Flow):

```
1. backend/main.py
   └─> Entry point, lifespan manager
   └─> Calls: core/plugin_loader.py
   └─> Calls: core/db.py
   └─> Calls: api/v1/endpoints/plugins.py

2. backend/core/plugin_loader.py
   └─> Plugin discovery and loading
   └─> Scans: plugins/ directory
   └─> Imports: plugins/{name}/backend/__init__.py

3. backend/core/db.py
   └─> Database initialization
   └─> Creates tables from registered models

4. backend/api/v1/endpoints/plugins.py
   └─> Plugin metadata API
   └─> Returns: GET /api/v1/plugins
```

### Plugin Backend Files (Per Plugin):

```
plugins/{plugin_name}/backend/
├── __init__.py          → Exports router, models, init function
├── routes.py            → FastAPI route handlers
├── models.py            → SQLAlchemy models
├── schemas.py           → Pydantic validation schemas
└── permissions.py       → Permission/role initialization
```

### Frontend Files (Runtime Flow):

```
1. frontend/src/main.jsx
   └─> Entry point
   └─> Renders: App.jsx

2. frontend/src/App.jsx
   └─> Wraps with AuthProvider
   └─> Calls: hooks/usePlugins.js
   └─> Wraps with: PluginProviderLoader
   └─> Generates routes using: components/plugins/PluginLoader.jsx

3. frontend/src/hooks/usePlugins.js
   └─> Fetches: GET /api/v1/plugins
   └─> Returns: plugin metadata

4. frontend/src/components/plugins/PluginLoader.jsx
   └─> Discovers components via glob
   └─> Maps components
   └─> Loads component on route match

5. frontend/src/components/plugins/PluginProviderLoader.jsx
   └─> Discovers providers via glob
   └─> Wraps app with all providers
```

### Plugin Frontend Files (Per Plugin):

```
plugins/{plugin_name}/frontend/
├── components/
│   ├── {Plugin}Layout.jsx       → Main layout component
│   ├── {Plugin}Dashboard.jsx    → Dashboard component
│   ├── {Plugin}AdminPage.jsx    → Admin component
│   └── {Plugin}Sidebar.jsx      → Sidebar component
├── providers/
│   └── {Plugin}Provider.jsx     → React context provider
└── contexts/
    └── {Plugin}Context.jsx      → React context (if needed)
```

---

## 🔄 **Complete Flow Summary**

### Backend Startup Sequence:

```
1. main.py (lifespan)
   ↓
2. plugin_loader.py (load_plugins)
   ↓
3. plugins/ directory scan
   ↓
4. plugins/{name}/backend/__init__.py import
   ↓
5. Routes stored in PluginManager
   ↓
6. main.py registers routes with FastAPI
   ↓
7. db.py initializes database (plugin models registered)
   ↓
8. main.py calls init_{plugin}_plugin() from permissions.py
   ↓
9. API ready: /api/v1/plugins endpoint available
```

### Frontend Startup Sequence:

```
1. main.jsx
   ↓
2. App.jsx
   ↓
3. usePlugins.js → Fetches /api/v1/plugins
   ↓
4. PluginLoader.jsx → Glob discovers components (build time)
   ↓
5. PluginProviderLoader.jsx → Glob discovers providers (build time)
   ↓
6. App.jsx → Generates routes from plugin metadata
   ↓
7. PluginProviderLoader wraps app with providers
   ↓
8. App ready: Routes available, components lazy-loaded
```

### Runtime Sequence (User Navigation):

```
1. User navigates to /clinical
   ↓
2. React Router matches route
   ↓
3. PluginLoader receives pluginName="clinical", componentName="Layout"
   ↓
4. PluginLoader looks up in pluginComponentMap
   ↓
5. Lazy loads plugins/clinical/frontend/components/ClinicalLayout.jsx
   ↓
6. ClinicalLayout renders
   ↓
7. Component uses ClinicalTrialProvider context
   ↓
8. Component makes API call to /plugins/clinical/trials
   ↓
9. routes.py handles request
   ↓
10. Returns data, component displays
```

---

## ✅ **Key Takeaways**

**Each Phase Has Specific Files:**

- **Discovery**: `plugin_loader.py`, `PluginLoader.jsx`, `PluginProviderLoader.jsx`
- **Registration**: `main.py` (routes), `db.py` (models)
- **Metadata**: `endpoints/plugins.py` (API), `usePlugins.js` (fetch)
- **Runtime**: `PluginLoader.jsx` (component loading), plugin component files

**The System is Fully Dynamic:**
- No hardcoded plugin names in any core file
- All discovery happens via filesystem scanning
- All loading happens via dynamic imports
- Complete isolation between plugins and core

