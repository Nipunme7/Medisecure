-- Database initialization script for Modern UserSpice
-- This script will be run when the PostgreSQL container starts

-- Create the main database if it doesn't exist
-- (This is handled by POSTGRES_DB environment variable)

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create a function to generate tenant-specific database names
CREATE OR REPLACE FUNCTION generate_tenant_db_name(tenant_id TEXT)
RETURNS TEXT AS $$
BEGIN
    RETURN 'tenant_' || replace(tenant_id, '-', '_');
END;
$$ LANGUAGE plpgsql;

-- Create a function to create tenant databases
CREATE OR REPLACE FUNCTION create_tenant_database(tenant_id TEXT)
RETURNS VOID AS $$
DECLARE
    db_name TEXT;
BEGIN
    db_name := generate_tenant_db_name(tenant_id);
    
    -- Create the database if it doesn't exist
    EXECUTE 'CREATE DATABASE ' || quote_ident(db_name) || ' TEMPLATE template0';
    
    -- Grant permissions to the main user
    EXECUTE 'GRANT ALL PRIVILEGES ON DATABASE ' || quote_ident(db_name) || ' TO ' || current_user;
END;
$$ LANGUAGE plpgsql;

-- Create a function to drop tenant databases
CREATE OR REPLACE FUNCTION drop_tenant_database(tenant_id TEXT)
RETURNS VOID AS $$
DECLARE
    db_name TEXT;
BEGIN
    db_name := generate_tenant_db_name(tenant_id);
    
    -- Terminate all connections to the database
    EXECUTE 'SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = ' || quote_literal(db_name);
    
    -- Drop the database
    EXECUTE 'DROP DATABASE IF EXISTS ' || quote_ident(db_name);
END;
$$ LANGUAGE plpgsql;

-- Create initial tables for the main database
-- (These will be created by SQLAlchemy models, but we can add some initial data here)

-- Insert initial admin user (password will be hashed by the application)
-- INSERT INTO users (id, email, username, hashed_password, is_active, is_superuser, created_at)
-- VALUES (
--     uuid_generate_v4(),
--     'admin@modernuserspice.com',
--     'admin',
--     crypt('admin123', gen_salt('bf')),
--     true,
--     true,
--     NOW()
-- );

-- Create initial roles
-- INSERT INTO roles (id, name, description, created_at)
-- VALUES 
--     (uuid_generate_v4(), 'admin', 'System Administrator', NOW()),
--     (uuid_generate_v4(), 'user', 'Regular User', NOW()),
--     (uuid_generate_v4(), 'guest', 'Guest User', NOW());

-- Create initial tenant
-- INSERT INTO tenants (id, name, domain, is_active, created_at)
-- VALUES (
--     uuid_generate_v4(),
--     'Default Tenant',
--     'localhost',
--     true,
--     NOW()
-- );

-- Grant necessary permissions
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO current_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO current_user;
