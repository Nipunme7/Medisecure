# Complete Role System Explanation

## 📋 Core Roles (Main Application)

**Location**: `backend/services/init_data.py`  
**Hardcoded**: ✅ YES - Hardcoded in main codebase  
**System Roles**: ✅ YES (`is_system_role = True` - cannot be deleted)

### 1. **ADMIN**
- **Description**: System Administrator
- **is_system_role**: `True` (cannot be deleted)
- **Permissions** (ALL):
  - `users.*` (create, read, update, delete)
  - `roles.*` (create, read, update, delete)
  - `tenants.*` (create, read, update, delete)
  - `system.admin`
  - `system.settings`

### 2. **USER**
- **Description**: Regular User
- **is_system_role**: `True` (cannot be deleted)
- **Permissions** (READ-ONLY):
  - `users.read`
  - `roles.read`
  - `tenants.read`

### 3. **GUEST**
- **Description**: Guest User
- **is_system_role**: `True` (cannot be deleted)
- **Permissions** (MINIMAL):
  - `users.read`

---

## 🔌 Plugin Roles (Clinical Plugin)

**Location**: `plugins/clinical/backend/permissions.py`  
**Hardcoded**: ❌ NO - Defined in plugin, NOT in main codebase  
**System Roles**: ❌ NO (`is_system_role = False` - can be deleted if plugin removed)

**Current Status**: ⚠️ **MISSING** - The `permissions.py` file was deleted. Expected roles:

### 1. **CLINICAL_ADMIN**
- **Description**: Administrator for Clinical Trials module
- **is_system_role**: `False` (plugin role)
- **Permissions**:
  - `clinical.access`
  - `clinical.trials.create`
  - `clinical.trials.read`
  - `clinical.trials.update`
  - `clinical.trials.delete`
  - `clinical.trials.manage_users`
  - `clinical.user_trials.read_all`

### 2. **PRINCIPAL_INVESTIGATOR**
- **Description**: Manages specific clinical trials
- **is_system_role**: `False`
- **Permissions**:
  - `clinical.access`
  - `clinical.trials.read`
  - `clinical.trials.update`
  - `clinical.trials.manage_users`

### 3. **CLINICAL_COORDINATOR**
- **Description**: Coordinates patient activities and data collection
- **is_system_role**: `False`
- **Permissions**:
  - `clinical.access`
  - `clinical.trials.read`
  - `clinical.trials.manage_users`

### 4. **DATA_ANALYST**
- **Description**: Analyzes data from clinical trials (read-only)
- **is_system_role**: `False`
- **Permissions**:
  - `clinical.access`
  - `clinical.trials.read`
  - `clinical.user_trials.read_all`

---

## 🎯 How Plugin Roles Work

### ✅ Plugin Roles Are NOT Hardcoded

**Where Plugin Roles Are Defined:**
- 📁 `plugins/clinical/backend/permissions.py` (currently MISSING)
- Should contain:
  - `create_clinical_permissions(db)` - Creates plugin permissions
  - `create_clinical_roles(db)` - Creates plugin roles
  - `init_clinical_plugin(db)` - Main initialization function

### How They're Initialized

**Process** (in `backend/main.py` → `lifespan` function):

1. **Step 1**: Load plugins (`load_plugins()`)
2. **Step 2**: Register plugin routes
3. **Step 3**: Initialize database (`init_db()`)
4. **Step 4**: Initialize plugin permissions/roles:
   ```python
   try:
       from plugins.clinical.backend.permissions import init_clinical_plugin
       init_clinical_plugin(db)
   except ImportError:
       print("⚠️  Clinical plugin not found, skipping initialization")
   ```

**What Happens:**
- ✅ If `permissions.py` exists: Plugin roles are created in database
- ✅ If `permissions.py` missing: Skips silently (ImportError caught)
- ✅ Main app continues to work even if plugin is missing

### Main App Hardcoding

**In `backend/main.py`:**
- ❌ **NO hardcoding** of plugin roles in main codebase
- ✅ **Only hardcoded**: `try/except` block to call `init_clinical_plugin()`
- ✅ **Result**: If plugin is removed, main app still works (ImportError caught)

**Why This Is Safe:**
- Plugin roles are defined in plugin's own `permissions.py`
- Main app only tries to import and call `init_clinical_plugin()`
- If plugin doesn't exist, ImportError is caught and app continues
- No plugin role names are hardcoded in main codebase

---

## 🔍 Important Distinction: Roles vs Trial Roles

### System Roles (Database: `roles` table)

**What They Are:**
- Global roles assigned to users (stored in `user_roles` table)
- Core roles: `admin`, `user`, `guest`
- Plugin roles: `clinical_admin`, `principal_investigator`, etc.

**How They Work:**
- User has role globally across entire system
- One user can have multiple roles
- Stored in: `user_roles` junction table

**Example:**
```
User ID: 1
Roles: [admin, clinical_admin]
→ User has admin rights globally
→ User has clinical_admin rights globally
```

### Trial-Specific Roles (Database: `user_trial_roles` table)

**What They Are:**
- Roles assigned per clinical trial (stored in `user_trial_roles` table)
- These are **ENUMS** in `plugins/clinical/backend/models.py`, NOT database roles
- Same user can have different roles in different trials

**Enum Values** (from `models.py`):
```python
class UserTrialRole(str, enum.Enum):
    PRINCIPAL_INVESTIGATOR = "principal_investigator"
    CLINICAL_COORDINATOR = "clinical_coordinator"
    DATA_COORDINATOR = "data_coordinator"
    RESEARCH_ASSISTANT = "research_assistant"
    DATA_ANALYST = "data_analyst"
    MONITOR = "monitor"
```

**How They Work:**
- User has role for a specific trial
- One user can be PI on Trial A, but Coordinator on Trial B
- Stored in: `user_trial_roles` junction table

**Example:**
```
User ID: 1
Trial 1: principal_investigator
Trial 2: clinical_coordinator
→ User is PI on Trial 1
→ User is Coordinator on Trial 2
```

**Key Difference:**
- **System Roles** (`roles` table): Global, apply to everything
- **Trial Roles** (`user_trial_roles` table): Per-trial, stored as enum values

---

## ✅ Summary

### Core Roles
- **Count**: 3 roles (`admin`, `user`, `guest`)
- **Hardcoded**: ✅ YES - in `backend/services/init_data.py`
- **System Roles**: ✅ YES - `is_system_role = True`
- **Cannot Delete**: ✅ YES - protected by `is_system_role` flag

### Plugin Roles
- **Count**: 0 currently (permissions.py missing, expected 4 roles)
- **Hardcoded**: ❌ NO - defined in plugin's `permissions.py`
- **System Roles**: ❌ NO - `is_system_role = False`
- **Can Delete**: ✅ YES - if plugin removed, roles can be removed

### Main App Dependency
- **Hardcoded Plugin Role Names**: ❌ NO
- **Hardcoded Plugin Calls**: ✅ YES (try/except block with ImportError catch)
- **Safe If Plugin Missing**: ✅ YES - app continues to work

### Answer to Your Question

**Are plugin roles hardcoded in main codebase?**

❌ **NO** - Plugin roles are **NOT hardcoded** in the main codebase. They are:
- Defined in plugin's own `permissions.py` file
- Initialized via plugin's `init_clinical_plugin()` function
- Only referenced in main app via a safe `try/except` block
- If plugin is removed, main app still works (ImportError caught)

**The only "hardcoding" is:**
- A `try/except` block in `main.py` that attempts to import and call `init_clinical_plugin()`
- If the import fails, it's caught and the app continues
- No plugin role names, permissions, or logic are hardcoded in main codebase

---

## 📊 Complete Role List (Current State)

**Database Roles** (`roles` table):
1. ✅ `admin` - System Administrator (core, system role)
2. ✅ `user` - Regular User (core, system role)
3. ✅ `guest` - Guest User (core, system role)
4. ❌ `clinical_admin` - Clinical Admin (plugin, missing - permissions.py deleted)
5. ❌ `principal_investigator` - Principal Investigator (plugin, missing)
6. ❌ `clinical_coordinator` - Clinical Coordinator (plugin, missing)
7. ❌ `data_analyst` - Data Analyst (plugin, missing)

**Trial Role Enums** (`user_trial_roles.role` column):
- `principal_investigator`
- `clinical_coordinator`
- `data_coordinator`
- `research_assistant`
- `data_analyst`
- `monitor`

---

## 🔧 To Add Plugin Roles Back

If you want to restore the clinical plugin roles, you need to create:
- `plugins/clinical/backend/permissions.py` with the role definitions
- The main app will automatically call `init_clinical_plugin()` on startup
- Roles will be created in the database automatically

