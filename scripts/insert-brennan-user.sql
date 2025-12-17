-- Insert Brennan Christen user data back into the database
-- This script recreates the user in auth.auth_users, auth.auth_user_profiles, and brokerage.agents

-- 1. Insert user in auth.auth_users
INSERT INTO auth.auth_users (
  id,
  provider,
  username,
  password,
  first_name,
  middle_name,
  last_name,
  display_name,
  email,
  phone,
  source_system,
  verified,
  sub,
  enabled,
  created_by,
  created_at,
  updated_at,
  deleted
) VALUES (
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f0',
  'cognito',
  'brennanchristen',
  '$2b$10$abcdefghijklmnopqrstuvwxyz123456',
  'Brennan',
  null,
  'Christen',
  'Brennan Christen',
  'brennanchristen@homeservices.com',
  '+15035550110',
  'ARRIVE',
  true,
  '64d884e8-a041-702f-2a22-4625925517f5',
  true,
  'system',
  NOW(),
  NOW(),
  false
)
ON CONFLICT (id) DO UPDATE SET
  provider = EXCLUDED.provider,
  username = EXCLUDED.username,
  first_name = EXCLUDED.first_name,
  middle_name = EXCLUDED.middle_name,
  last_name = EXCLUDED.last_name,
  display_name = EXCLUDED.display_name,
  email = EXCLUDED.email,
  phone = EXCLUDED.phone,
  source_system = EXCLUDED.source_system,
  verified = EXCLUDED.verified,
  sub = EXCLUDED.sub,
  enabled = EXCLUDED.enabled,
  updated_at = NOW();

-- 2. Insert user profile in auth.user_profiles
INSERT INTO auth.user_profiles (
  id,
  user_id,
  address,
  preferred_username,
  gender,
  birthday,
  locale,
  created_by,
  created_at,
  updated_at,
  deleted
) VALUES (
  '01936d1a-8c4b-7b40-8f2e-a1b2c3d4e5f0',
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f0',
  '550 West Hills Boulevard, Portland, OR 97221',
  'brennanchristen',
  'male',
  '1990-04-25',
  'en-US',
  'system',
  NOW(),
  NOW(),
  false
)
ON CONFLICT (id) DO UPDATE SET
  user_id = EXCLUDED.user_id,
  address = EXCLUDED.address,
  preferred_username = EXCLUDED.preferred_username,
  gender = EXCLUDED.gender,
  birthday = EXCLUDED.birthday,
  locale = EXCLUDED.locale,
  updated_at = NOW();

-- 3. Insert agent record in brokerage.agents
INSERT INTO brokerage.agents (
  id,
  user_id,
  created_by,
  created_at,
  updated_at,
  deleted
) VALUES (
  '01936d1b-8d4b-7c50-9f3e-b2c3d4e5f6a5',
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f0',
  'system',
  NOW(),
  NOW(),
  false
)
ON CONFLICT (id) DO UPDATE SET
  user_id = EXCLUDED.user_id,
  updated_at = NOW();

-- Verify the inserts
SELECT 'User created/updated' as status, id, email, first_name, last_name 
FROM auth.auth_users 
WHERE id = '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f0';

SELECT 'Profile created/updated' as status, id, user_id, address 
FROM auth.user_profiles 
WHERE user_id = '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f0';

SELECT 'Agent created/updated' as status, id, user_id 
FROM brokerage.agents 
WHERE user_id = '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f0';
