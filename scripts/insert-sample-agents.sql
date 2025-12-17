-- Insert sample agents for testing
-- Creates multiple agents with users in auth schema and agents in brokerage schema

-- Agent 1: Sarah Johnson
DO $$
DECLARE
  v_user_id UUID;
BEGIN
  INSERT INTO auth.auth_users (
    id,
    provider,
    username,
    password,
    first_name,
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
    gen_random_uuid(),
    'cognito',
    'sarah.johnson',
    '$2b$10$samplehash123456789',
    'Sarah',
    'Johnson',
    'Sarah Johnson',
    'sarah.johnson@longrealty.com',
    '+14805551234',
    'ARRIVE',
    true,
    gen_random_uuid()::text,
    true,
    'system',
    NOW(),
    NOW(),
    false
  )
  ON CONFLICT (email) DO UPDATE SET updated_at = NOW()
  RETURNING id INTO v_user_id;

  INSERT INTO brokerage.agents (
    id,
    user_id,
    commission_percentage,
    created_by,
    created_at,
    updated_at,
    deleted
  ) VALUES (
    gen_random_uuid(),
    v_user_id::text,
    3.0,
    'system',
    NOW(),
    NOW(),
    false
  )
  ON CONFLICT DO NOTHING;
END $$;

-- Agent 2: Michael Chen
DO $$
DECLARE
  v_user_id UUID;
BEGIN
  INSERT INTO auth.auth_users (
    id,
    provider,
    username,
    password,
    first_name,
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
    gen_random_uuid(),
    'cognito',
    'michael.chen',
    '$2b$10$samplehash123456789',
    'Michael',
    'Chen',
    'Michael Chen',
    'michael.chen@windermere.com',
    '+12065552345',
    'ARRIVE',
    true,
    gen_random_uuid()::text,
    true,
    'system',
    NOW(),
    NOW(),
    false
  )
  ON CONFLICT (email) DO UPDATE SET updated_at = NOW()
  RETURNING id INTO v_user_id;

  INSERT INTO brokerage.agents (
    id,
    user_id,
    commission_percentage,
    created_by,
    created_at,
    updated_at,
    deleted
  ) VALUES (
    gen_random_uuid(),
    v_user_id::text,
    2.5,
    'system',
    NOW(),
    NOW(),
    false
  )
  ON CONFLICT DO NOTHING;
END $$;

-- Agent 3: Jennifer Martinez
DO $$
DECLARE
  v_user_id UUID;
BEGIN
  INSERT INTO auth.auth_users (
    id,
    provider,
    username,
    password,
    first_name,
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
    gen_random_uuid(),
    'cognito',
    'jennifer.martinez',
    '$2b$10$samplehash123456789',
    'Jennifer',
    'Martinez',
    'Jennifer Martinez',
    'jennifer.martinez@remax.com',
    '+13035553456',
    'ARRIVE',
    true,
    gen_random_uuid()::text,
    true,
    'system',
    NOW(),
    NOW(),
    false
  )
  ON CONFLICT (email) DO UPDATE SET updated_at = NOW()
  RETURNING id INTO v_user_id;

  INSERT INTO brokerage.agents (
    id,
    user_id,
    commission_percentage,
    created_by,
    created_at,
    updated_at,
    deleted
  ) VALUES (
    gen_random_uuid(),
    v_user_id::text,
    3.5,
    'system',
    NOW(),
    NOW(),
    false
  )
  ON CONFLICT DO NOTHING;
END $$;

-- Agent 4: David Thompson
DO $$
DECLARE
  v_user_id UUID;
BEGIN
  INSERT INTO auth.auth_users (
    id,
    provider,
    username,
    password,
    first_name,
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
    gen_random_uuid(),
    'cognito',
    'david.thompson',
    '$2b$10$samplehash123456789',
    'David',
    'Thompson',
    'David Thompson',
    'david.thompson@kw.com',
    '+15035554567',
    'ARRIVE',
    true,
    gen_random_uuid()::text,
    true,
    'system',
    NOW(),
    NOW(),
    false
  )
  ON CONFLICT (email) DO UPDATE SET updated_at = NOW()
  RETURNING id INTO v_user_id;

  INSERT INTO brokerage.agents (
    id,
    user_id,
    commission_percentage,
    created_by,
    created_at,
    updated_at,
    deleted
  ) VALUES (
    gen_random_uuid(),
    v_user_id::text,
    2.75,
    'system',
    NOW(),
    NOW(),
    false
  )
  ON CONFLICT DO NOTHING;
END $$;

-- Agent 5: Amanda Wilson
DO $$
DECLARE
  v_user_id UUID;
BEGIN
  INSERT INTO auth.auth_users (
    id,
    provider,
    username,
    password,
    first_name,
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
    gen_random_uuid(),
    'cognito',
    'amanda.wilson',
    '$2b$10$samplehash123456789',
    'Amanda',
    'Wilson',
    'Amanda Wilson',
    'amanda.wilson@coldwellbanker.com',
    '+14155555678',
    'ARRIVE',
    true,
    gen_random_uuid()::text,
    true,
    'system',
    NOW(),
    NOW(),
    false
  )
  ON CONFLICT (email) DO UPDATE SET updated_at = NOW()
  RETURNING id INTO v_user_id;

  INSERT INTO brokerage.agents (
    id,
    user_id,
    commission_percentage,
    created_by,
    created_at,
    updated_at,
    deleted
  ) VALUES (
    gen_random_uuid(),
    v_user_id::text,
    3.25,
    'system',
    NOW(),
    NOW(),
    false
  )
  ON CONFLICT DO NOTHING;
END $$;

-- Verify the inserts
SELECT 
  u.id as user_id,
  u.first_name,
  u.last_name,
  u.email,
  a.id as agent_id,
  a.commission_percentage
FROM auth.auth_users u
LEFT JOIN brokerage.agents a ON a.user_id = u.id::text
WHERE u.email IN (
  'sarah.johnson@longrealty.com',
  'michael.chen@windermere.com',
  'jennifer.martinez@remax.com',
  'david.thompson@kw.com',
  'amanda.wilson@coldwellbanker.com'
)
ORDER BY u.email;
    id,
    provider,
    username,
    password,
    first_name,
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
    gen_random_uuid()::text,
    'cognito',
    'sarah.johnson',
    '$2b$10$samplehash123456789',
    'Sarah',
    'Johnson',
    'Sarah Johnson',
    'sarah.johnson@longrealty.com',
    '+14805551234',
    'ARRIVE',
    true,
    gen_random_uuid()::text,
    true,
    'system',
    NOW(),
    NOW(),
    false
  )
  ON CONFLICT (email) DO UPDATE SET updated_at = NOW()
  RETURNING id INTO v_user_id;

  INSERT INTO brokerage.agents (
    id,
    user_id,
    commission_percentage,
    created_by,
    created_at,
    updated_at,
    deleted
  ) VALUES (
    gen_random_uuid()::text,
    v_user_id,
    3.0,
    'system',
    NOW(),
    NOW(),
    false
  )
  ON CONFLICT (user_id) DO NOTHING;
END $$;

-- Agent 2: Michael Chen
DO $$
DECLARE
  v_user_id TEXT;
BEGIN
  INSERT INTO auth.auth_users (
    id,
    provider,
    username,
    password,
    first_name,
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
    gen_random_uuid()::text,
    'cognito',
    'michael.chen',
    '$2b$10$samplehash123456789',
    'Michael',
    'Chen',
    'Michael Chen',
    'michael.chen@windermere.com',
    '+12065552345',
    'ARRIVE',
    true,
    gen_random_uuid()::text,
    true,
    'system',
    NOW(),
    NOW(),
    false
  )
  ON CONFLICT (email) DO UPDATE SET updated_at = NOW()
  RETURNING id INTO v_user_id;

  INSERT INTO brokerage.agents (
    id,
    user_id,
    commission_percentage,
    created_by,
    created_at,
    updated_at,
    deleted
  ) VALUES (
    gen_random_uuid()::text,
    v_user_id,
    2.5,
    'system',
    NOW(),
    NOW(),
    false
  )
  ON CONFLICT (user_id) DO NOTHING;
END $$;

-- Agent 3: Jennifer Martinez
DO $$
DECLARE
  v_user_id TEXT;
BEGIN
  INSERT INTO auth.auth_users (
    id,
    provider,
    username,
    password,
    first_name,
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
    gen_random_uuid()::text,
    'cognito',
    'jennifer.martinez',
    '$2b$10$samplehash123456789',
    'Jennifer',
    'Martinez',
    'Jennifer Martinez',
    'jennifer.martinez@remax.com',
    '+13035553456',
    'ARRIVE',
    true,
    gen_random_uuid()::text,
    true,
    'system',
    NOW(),
    NOW(),
    false
  )
  ON CONFLICT (email) DO UPDATE SET updated_at = NOW()
  RETURNING id INTO v_user_id;

  INSERT INTO brokerage.agents (
    id,
    user_id,
    commission_percentage,
    created_by,
    created_at,
    updated_at,
    deleted
  ) VALUES (
    gen_random_uuid()::text,
    v_user_id,
    3.5,
    'system',
    NOW(),
    NOW(),
    false
  )
  ON CONFLICT (user_id) DO NOTHING;
END $$;

-- Agent 4: David Thompson
DO $$
DECLARE
  v_user_id TEXT;
BEGIN
  INSERT INTO auth.auth_users (
    id,
    provider,
    username,
    password,
    first_name,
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
    gen_random_uuid()::text,
    'cognito',
    'david.thompson',
    '$2b$10$samplehash123456789',
    'David',
    'Thompson',
    'David Thompson',
    'david.thompson@kw.com',
    '+15035554567',
    'ARRIVE',
    true,
    gen_random_uuid()::text,
    true,
    'system',
    NOW(),
    NOW(),
    false
  )
  ON CONFLICT (email) DO UPDATE SET updated_at = NOW()
  RETURNING id INTO v_user_id;

  INSERT INTO brokerage.agents (
    id,
    user_id,
    commission_percentage,
    created_by,
    created_at,
    updated_at,
    deleted
  ) VALUES (
    gen_random_uuid()::text,
    v_user_id,
    2.75,
    'system',
    NOW(),
    NOW(),
    false
  )
  ON CONFLICT (user_id) DO NOTHING;
END $$;

-- Agent 5: Amanda Wilson
DO $$
DECLARE
  v_user_id TEXT;
BEGIN
  INSERT INTO auth.auth_users (
    id,
    provider,
    username,
    password,
    first_name,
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
    gen_random_uuid()::text,
    'cognito',
    'amanda.wilson',
    '$2b$10$samplehash123456789',
    'Amanda',
    'Wilson',
    'Amanda Wilson',
    'amanda.wilson@coldwellbanker.com',
    '+14155555678',
    'ARRIVE',
    true,
    gen_random_uuid()::text,
    true,
    'system',
    NOW(),
    NOW(),
    false
  )
  ON CONFLICT (email) DO UPDATE SET updated_at = NOW()
  RETURNING id INTO v_user_id;

  INSERT INTO brokerage.agents (
    id,
    user_id,
    commission_percentage,
    created_by,
    created_at,
    updated_at,
    deleted
  ) VALUES (
    gen_random_uuid()::text,
    v_user_id,
    3.25,
    'system',
    NOW(),
    NOW(),
    false
  )
  ON CONFLICT (user_id) DO NOTHING;
END $$;

-- Verify the inserts
SELECT 
  u.id as user_id,
  u.first_name,
  u.last_name,
  u.email,
  a.id as agent_id,
  a.commission_percentage
FROM auth.auth_users u
LEFT JOIN brokerage.agents a ON a.user_id = u.id::text
WHERE u.email IN (
  'sarah.johnson@longrealty.com',
  'michael.chen@windermere.com',
  'jennifer.martinez@remax.com',
  'david.thompson@kw.com',
  'amanda.wilson@coldwellbanker.com'
)
ORDER BY u.email;
  id,
  provider,
  username,
  password,
  first_name,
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
  uuid_generate_v7(),
  'cognito',
  'sarah.johnson',
  '$2b$10$samplehash123456789',
  'Sarah',
  'Johnson',
  'Sarah Johnson',
  'sarah.johnson@longrealty.com',
  '+14805551234',
  'ARRIVE',
  true,
  uuid_generate_v4()::text,
  true,
  'system',
  NOW(),
  NOW(),
  false
)
ON CONFLICT (email) DO NOTHING
RETURNING id;

INSERT INTO brokerage.agents (
  id,
  user_id,
  license_number,
  license_state,
  created_by,
  created_at,
  updated_at,
  deleted
) SELECT
  uuid_generate_v7(),
  u.id,
  'AZ-BR-123456',
  'AZ',
  'system',
  NOW(),
  NOW(),
  false
FROM auth.auth_users u
WHERE u.email = 'sarah.johnson@longrealty.com'
ON CONFLICT (user_id) DO NOTHING;

-- Agent 2: Michael Chen
INSERT INTO auth.auth_users (
  id,
  provider,
  username,
  password,
  first_name,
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
  uuid_generate_v7(),
  'cognito',
  'michael.chen',
  '$2b$10$samplehash123456789',
  'Michael',
  'Chen',
  'Michael Chen',
  'michael.chen@windermere.com',
  '+12065552345',
  'ARRIVE',
  true,
  uuid_generate_v4()::text,
  true,
  'system',
  NOW(),
  NOW(),
  false
)
ON CONFLICT (email) DO NOTHING;

INSERT INTO brokerage.agents (
  id,
  user_id,
  license_number,
  license_state,
  created_by,
  created_at,
  updated_at,
  deleted
) SELECT
  uuid_generate_v7(),
  u.id,
  'WA-BR-789012',
  'WA',
  'system',
  NOW(),
  NOW(),
  false
FROM auth.auth_users u
WHERE u.email = 'michael.chen@windermere.com'
ON CONFLICT (user_id) DO NOTHING;

-- Agent 3: Jennifer Martinez
INSERT INTO auth.auth_users (
  id,
  provider,
  username,
  password,
  first_name,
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
  uuid_generate_v7(),
  'cognito',
  'jennifer.martinez',
  '$2b$10$samplehash123456789',
  'Jennifer',
  'Martinez',
  'Jennifer Martinez',
  'jennifer.martinez@remax.com',
  '+13035553456',
  'ARRIVE',
  true,
  uuid_generate_v4()::text,
  true,
  'system',
  NOW(),
  NOW(),
  false
)
ON CONFLICT (email) DO NOTHING;

INSERT INTO brokerage.agents (
  id,
  user_id,
  license_number,
  license_state,
  created_by,
  created_at,
  updated_at,
  deleted
) SELECT
  uuid_generate_v7(),
  u.id,
  'CO-BR-345678',
  'CO',
  'system',
  NOW(),
  NOW(),
  false
FROM auth.auth_users u
WHERE u.email = 'jennifer.martinez@remax.com'
ON CONFLICT (user_id) DO NOTHING;

-- Agent 4: David Thompson
INSERT INTO auth.auth_users (
  id,
  provider,
  username,
  password,
  first_name,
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
  uuid_generate_v7(),
  'cognito',
  'david.thompson',
  '$2b$10$samplehash123456789',
  'David',
  'Thompson',
  'David Thompson',
  'david.thompson@kw.com',
  '+15035554567',
  'ARRIVE',
  true,
  uuid_generate_v4()::text,
  true,
  'system',
  NOW(),
  NOW(),
  false
)
ON CONFLICT (email) DO NOTHING;

INSERT INTO brokerage.agents (
  id,
  user_id,
  license_number,
  license_state,
  created_by,
  created_at,
  updated_at,
  deleted
) SELECT
  uuid_generate_v7(),
  u.id,
  'OR-BR-901234',
  'OR',
  'system',
  NOW(),
  NOW(),
  false
FROM auth.auth_users u
WHERE u.email = 'david.thompson@kw.com'
ON CONFLICT (user_id) DO NOTHING;

-- Agent 5: Amanda Wilson
INSERT INTO auth.auth_users (
  id,
  provider,
  username,
  password,
  first_name,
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
  uuid_generate_v7(),
  'cognito',
  'amanda.wilson',
  '$2b$10$samplehash123456789',
  'Amanda',
  'Wilson',
  'Amanda Wilson',
  'amanda.wilson@coldwellbanker.com',
  '+14155555678',
  'ARRIVE',
  true,
  uuid_generate_v4()::text,
  true,
  'system',
  NOW(),
  NOW(),
  false
)
ON CONFLICT (email) DO NOTHING;

INSERT INTO brokerage.agents (
  id,
  user_id,
  license_number,
  license_state,
  created_by,
  created_at,
  updated_at,
  deleted
) SELECT
  uuid_generate_v7(),
  u.id,
  'CA-BR-567890',
  'CA',
  'system',
  NOW(),
  NOW(),
  false
FROM auth.auth_users u
WHERE u.email = 'amanda.wilson@coldwellbanker.com'
ON CONFLICT (user_id) DO NOTHING;

-- Verify the inserts
SELECT 
  u.id as user_id,
  u.first_name,
  u.last_name,
  u.email,
  a.id as agent_id,
  a.license_number,
  a.license_state
FROM auth.auth_users u
LEFT JOIN brokerage.agents a ON a.user_id = u.id
WHERE u.email IN (
  'sarah.johnson@longrealty.com',
  'michael.chen@windermere.com',
  'jennifer.martinez@remax.com',
  'david.thompson@kw.com',
  'amanda.wilson@coldwellbanker.com'
)
ORDER BY u.email;
