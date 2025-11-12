-- Initialize schemas for each service
-- This script runs once when the database is first created

CREATE SCHEMA IF NOT EXISTS brokerage;
CREATE SCHEMA IF NOT EXISTS auth;
CREATE SCHEMA IF NOT EXISTS consumer;

GRANT ALL PRIVILEGES ON SCHEMA brokerage TO admin;
GRANT ALL PRIVILEGES ON SCHEMA auth TO admin;
GRANT ALL PRIVILEGES ON SCHEMA consumer TO admin;

-- Set search path for admin user to include all schemas
ALTER USER admin SET search_path TO brokerage, auth, consumer, public;
