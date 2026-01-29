-- Test Data SQL Script
-- Creates sample data for testing the HSOA application

-- ============================================================================
-- 1. Create 11 Users in auth schema
-- Users 1-5 will be parties (buyers)
-- Users 6-11 will be agents
-- ============================================================================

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
) VALUES
-- Buyers/Parties (Users 1-5)
(
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f1',
  'local',
  'jsmith',
  '$2b$10$abcdefghijklmnopqrstuvwxyz123456',  -- bcrypt hash for 'password123'
  'John',
  'Michael',
  'Smith',
  'John Smith',
  'john.smith@example.com',
  '+15035550101',
  'ARRIVE',
  true,
 null,
  true,
  'system',
  NOW(),
  NOW(),
  false
),
(
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f2',
  'local',
  'sjohnson',
  '$2b$10$abcdefghijklmnopqrstuvwxyz123456',
  'Sarah',
  'Elizabeth',
  'Johnson',
  'Sarah Johnson',
  'sarah.johnson@example.com',
  '+15035550102',
  'ARRIVE',
  true,
  null,
  true,
  'system',
  NOW(),
  NOW(),
  false
),
(
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f3',
  'local',
  'mwilliams',
  '$2b$10$abcdefghijklmnopqrstuvwxyz123456',
  'Michael',
  'James',
  'Williams',
  'Mike Williams',
  'michael.williams@example.com',
  '+15035550103',
  'ARRIVE',
  true,
  null,
  true,
  'system',
  NOW(),
  NOW(),
  false
),
(
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f4',
  'local',
  'ebrown',
  '$2b$10$abcdefghijklmnopqrstuvwxyz123456',
  'Emily',
  'Rose',
  'Brown',
  'Emily Brown',
  'emily.brown@example.com',
  '+15035550104',
  'ARRIVE',
  true,
  null,
  true,
  'system',
  NOW(),
  NOW(),
  false
),
(
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f5',
  'local',
  'djones',
  '$2b$10$abcdefghijklmnopqrstuvwxyz123456',
  'David',
  'Robert',
  'Jones',
  'David Jones',
  'david.jones@example.com',
  '+15035550105',
  'ARRIVE',
  true,
  null,
  true,
  'system',
  NOW(),
  NOW(),
  false
),

-- Agents (Users 6-11)
(
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f6',
  'cognito',
  'greggbolinger',
  '$2b$10$abcdefghijklmnopqrstuvwxyz123456',  -- bcrypt hash for 'password123'
  'Gregg',
  null,
  'Bolinger',
  'Gregg Bolinger',
  'gregg+arrive@greggbolinger.com',
  '+13166506182',
  'ARRIVE',
  true,
  '44e86418-c061-709c-a2e8-2af556fcb22a',
  true,
  'system',
  NOW(),
  NOW(),
  false
),
(
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f7',
  'cognito',
  'bcgreijnautier',
  '$2b$10$abcdefghijklmnopqrstuvwxyz123456',
  'Benjamin',
  null,
  'Greijn-Lautier',
  'Benjamin Greijn-Lautier',
  'bcgreijnautier+arrive@gmail.com',
  '+15035550107',
  'ARRIVE',
  true,
  '04c80418-80d1-70b1-cb5b-a02ec90039ad',
  true,
  'system',
  NOW(),
  NOW(),
  false
),
(
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f8',
  'cognito',
  'raudelvaldes',
  '$2b$10$abcdefghijklmnopqrstuvwxyz123456',
  'Raudel',
  'Valdes',
  'Arias',
  'Raudel Valdes Arias',
  'raudel.hsoa@gmail.com',
  '+15035550108',
  'ARRIVE',
  true,
  '645884c8-d091-70e0-6bfa-569eb8de6a4b',
  true,
  'system',
  NOW(),
  NOW(),
  false
),
(
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f9',
  'cognito',
  'johnschearer',
  '$2b$10$abcdefghijklmnopqrstuvwxyz123456',
  'John',
  null,
  'Schearer',
  'John Schearer',
  'johnschearer-arrive@gmail.com',
  '+15035550109',
  'ARRIVE',
  true,
  '94c8b428-a0d1-707a-3900-575bd81d5faf',
  true,
  'system',
  NOW(),
  NOW(),
  false
),
(
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f0',
  'cognito',
  'brennanchristen',
  '$2b$10$abcdefghijklmnopqrstuvwxyz123456',
  'Brennan',
  null,
  'Christien',
  'Brennan Christien',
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
),
(
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5fa',
  'cognito',
  'drewdennis',
  '$2b$10$abcdefghijklmnopqrstuvwxyz123456',
  'Drew',
  null,
  'Dennis',
  'Drew Dennis',
  'dennisdrew+arrive1@gmail.com',
  '+15035550111',
  'ARRIVE',
  true,
  '44f88448-3051-70b5-60c5-16ebb530c26a',
  true,
  'system',
  NOW(),
  NOW(),
  false
);

-- ============================================================================
-- 1b. Create User Profiles for all 11 Users
-- Each user gets a profile with an address
-- ============================================================================

INSERT INTO auth.user_profiles (
  id,
  user_id,
  address1,
  address2,
  city,
  state,
  postal_code,
  preferred_username,
  gender,
  birthday,
  locale,
  created_by,
  created_at,
  updated_at,
  deleted
) VALUES
-- Profile for John Smith
(
  '01936d1a-8c4b-7b40-8f2e-a1b2c3d4e5f1',
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f1',  -- John Smith
  '456 Riverside Drive',
  null,
  'Portland',
  'OR',
  '97205',
  'jsmith',
  'male',
  '1985-03-15',
  'en-US',
  'system',
  NOW(),
  NOW(),
  false
),
-- Profile for Sarah Johnson
(
  '01936d1a-8c4b-7b40-8f2e-a1b2c3d4e5f2',
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f2',  -- Sarah Johnson
  '789 Sunset Boulevard',
  null,
  'Seattle',
  'WA',
  '98105',
  'sjohnson',
  'female',
  '1990-07-22',
  'en-US',
  'system',
  NOW(),
  NOW(),
  false
),
-- Profile for Michael Williams
(
  '01936d1a-8c4b-7b40-8f2e-a1b2c3d4e5f3',
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f3',  -- Michael Williams
  '123 University Street',
  null,
  'Eugene',
  'OR',
  '97403',
  'mwilliams',
  'male',
  '1988-11-08',
  'en-US',
  'system',
  NOW(),
  NOW(),
  false
),
-- Profile for Emily Brown
(
  '01936d1a-8c4b-7b40-8f2e-a1b2c3d4e5f4',
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f4',  -- Emily Brown
  '321 Capitol Way',
  null,
  'Salem',
  'OR',
  '97302',
  'ebrown',
  'female',
  '1992-05-30',
  'en-US',
  'system',
  NOW(),
  NOW(),
  false
),
-- Profile for David Jones
(
  '01936d1a-8c4b-7b40-8f2e-a1b2c3d4e5f5',
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f5',  -- David Jones
  '654 Mountain View Road',
  null,
  'Bend',
  'OR',
  '97702',
  'djones',
  'male',
  '1980-09-12',
  'en-US',
  'system',
  NOW(),
  NOW(),
  false
),
-- Profile for Gregg Bolinger (Agent)
(
  '01936d1a-8c4b-7b40-8f2e-a1b2c3d4e5f6',
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f6',  -- Gregg Bolinger
  '100 Pearl District Ave',
  null,
  'Portland',
  'OR',
  '97209',
  'greggbolinger',
  'male',
  '1980-01-15',
  'en-US',
  'system',
  NOW(),
  NOW(),
  false
),
-- Profile for Benjamin Greijn-Lautier (Agent)
(
  '01936d1a-8c4b-7b40-8f2e-a1b2c3d4e5f7',
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f7',  -- Benjamin Greijn-Lautier
  '200 Downtown Plaza',
  null,
  'Portland',
  'OR',
  '97201',
  'bcgreijnautier',
  'male',
  '1985-03-20',
  'en-US',
  'system',
  NOW(),
  NOW(),
  false
),
-- Profile for Raudel Valdes Arias (Agent)
(
  '01936d1a-8c4b-7b40-8f2e-a1b2c3d4e5f8',
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f8',  -- Raudel Valdes Arias
  '350 Waterfront Park Way',
  null,
  'Seattle',
  'WA',
  '98101',
  'raudelvaldes',
  'male',
  '1988-07-12',
  'en-US',
  'system',
  NOW(),
  NOW(),
  false
),
-- Profile for John Schearer (Agent)
(
  '01936d1a-8c4b-7b40-8f2e-a1b2c3d4e5f9',
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f9',  -- John Schearer
  '425 Lake Oswego Drive',
  null,
  'Lake Oswego',
  'OR',
  '97034',
  'johnschearer',
  'male',
  '1982-11-08',
  'en-US',
  'system',
  NOW(),
  NOW(),
  false
),
-- Profile for Brennan Christien (Agent)
(
  '01936d1a-8c4b-7b40-8f2e-a1b2c3d4e5f0',
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f0',  -- Brennan Christien
  '550 West Hills Boulevard',
  null,
  'Portland',
  'OR',
  '97221',
  'brennanchristen',
  'male',
  '1990-04-25',
  'en-US',
  'system',
  NOW(),
  NOW(),
  false
),
-- Profile for Drew Dennis (Agent)
(
  '01936d1a-8c4b-7b40-8f2e-a1b2c3d4e5fb',
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5fa',  -- Drew Dennis
  '600 Eastside Plaza',
  null,
  'Portland',
  'OR',
  '97214',
  'drewdennis',
  'male',
  '1987-09-18',
  'en-US',
  'system',
  NOW(),
  NOW(),
  false
);

-- ============================================================================
-- 2. Create 6 Agents in brokerage schema (linked to users 6-11)
-- ============================================================================

INSERT INTO brokerage.agents (
  id,
  user_id,
  created_by,
  created_at,
  updated_at,
  deleted
) VALUES
(
  '01936d1b-8d4b-7c50-9f3e-b2c3d4e5f6a1',
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f6',  -- Gregg Bolinger
  'system',
  NOW(),
  NOW(),
  false
),
(
  '01936d1b-8d4b-7c50-9f3e-b2c3d4e5f6a2',
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f7',  -- Benjamin Greijn-Lautier
  'system',
  NOW(),
  NOW(),
  false
),
(
  '01936d1b-8d4b-7c50-9f3e-b2c3d4e5f6a3',
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f8',  -- Raudel Valdes Arias
  'system',
  NOW(),
  NOW(),
  false
),
(
  '01936d1b-8d4b-7c50-9f3e-b2c3d4e5f6a4',
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f9',  -- John Schearer
  'system',
  NOW(),
  NOW(),
  false
),
(
  '01936d1b-8d4b-7c50-9f3e-b2c3d4e5f6a5',
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f0',  -- Brennan Christien
  'system',
  NOW(),
  NOW(),
  false
),
(
  '01936d1b-8d4b-7c50-9f3e-b2c3d4e5f6a6',
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5fa',  -- Drew Dennis
  'system',
  NOW(),
  NOW(),
  false
);

-- ============================================================================
-- 3. Create 5 Brokerage Transactions
-- Each transaction has a buyer agent and seller agent
-- ============================================================================

INSERT INTO brokerage.brokerage_transactions (
  id,
  buyer_agent_id,
  seller_agent_id,
  title,
  photo,
  street_direction_prefix,
  street_name,
  street_suffix,
  unit_number,
  city,
  state,
  postal_code,
  review_date,
  is_under_contract,
  contract_date,
  closed_date,
  closed_reason,
  financing_type,
  property_type,
  source_system,
  transaction_type,
  status,
  is_active,
  created_by,
  created_at,
  updated_at,
  deleted
) VALUES
-- Transaction 1: John Smith buying via Amanda Garcia (buyer) and Robert Martinez (seller)
(
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b1',
  '01936d1b-8d4b-7c50-9f3e-b2c3d4e5f6a1',  -- Amanda Garcia (buyer agent)
  '01936d1b-8d4b-7c50-9f3e-b2c3d4e5f6a2',  -- Robert Martinez (seller agent)
  '123 Oak Street, Unit 101',
  'https://example.com/photos/property1.jpg',
  'N',
  'Oak',
  'Street',
  '101',
  'Portland',
  'OR',
  '97201',
  NOW() - INTERVAL '30 days',
  true,
  NOW() - INTERVAL '15 days',
  NULL,
  NULL,
  'CONVENTIONAL',
  'RESIDENTIAL',
  'ARRIVE',
  'SALE',
  'UNDER_CONTRACT',
  true,
  'system',
  NOW(),
  NOW(),
  false
),

-- Transaction 2: Sarah Johnson buying via Lisa Rodriguez (buyer) and James Davis (seller)
(
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b2',
  '01936d1b-8d4b-7c50-9f3e-b2c3d4e5f6a3',  -- Lisa Rodriguez (buyer agent)
  '01936d1b-8d4b-7c50-9f3e-b2c3d4e5f6a4',  -- James Davis (seller agent)
  '456 Maple Avenue',
  'https://example.com/photos/property2.jpg',
  'S',
  'Maple',
  'Avenue',
  '',
  'Seattle',
  'WA',
  '98101',
  NOW() - INTERVAL '45 days',
  false,
  NOW() - INTERVAL '20 days',
  NULL,
  NULL,
  'FHA',
  'RESIDENTIAL',
  'ARRIVE',
  'SALE',
  'ACTIVE',
  true,
  'system',
  NOW(),
  NOW(),
  false
),

-- Transaction 3: Michael Williams buying via Karen Miller (buyer) and Amanda Garcia (seller)
(
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b3',
  '01936d1b-8d4b-7c50-9f3e-b2c3d4e5f6a5',  -- Karen Miller (buyer agent)
  '01936d1b-8d4b-7c50-9f3e-b2c3d4e5f6a1',  -- Amanda Garcia (seller agent)
  '789 Pine Lane, Apt 5B',
  'https://example.com/photos/property3.jpg',
  'E',
  'Pine',
  'Lane',
  '5B',
  'Eugene',
  'OR',
  '97401',
  NOW() - INTERVAL '60 days',
  false,
  NOW() - INTERVAL '40 days',
  NULL,
  NULL,
  'VA',
  'MULTI_FAMILY',
  'ARRIVE',
  'SALE',
  'PENDING',
  true,
  'system',
  NOW(),
  NOW(),
  false
),

-- Transaction 4: Emily Brown buying via Robert Martinez (buyer) and Lisa Rodriguez (seller)
(
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b4',
  '01936d1b-8d4b-7c50-9f3e-b2c3d4e5f6a2',  -- Robert Martinez (buyer agent)
  '01936d1b-8d4b-7c50-9f3e-b2c3d4e5f6a3',  -- Lisa Rodriguez (seller agent)
  '321 Birch Boulevard',
  'https://example.com/photos/property4.jpg',
  'W',
  'Birch',
  'Boulevard',
  '',
  'Salem',
  'OR',
  '97301',
  NOW() - INTERVAL '25 days',
  true,
  NOW() - INTERVAL '10 days',
  NULL,
  NULL,
  'CASH',
  'RESIDENTIAL',
  'ARRIVE',
  'SALE',
  'UNDER_CONTRACT',
  true,
  'system',
  NOW(),
  NOW(),
  false
),

-- Transaction 5: David Jones buying via James Davis (buyer) and Karen Miller (seller)
(
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b5',
  '01936d1b-8d4b-7c50-9f3e-b2c3d4e5f6a4',  -- James Davis (buyer agent)
  '01936d1b-8d4b-7c50-9f3e-b2c3d4e5f6a5',  -- Karen Miller (seller agent)
  '654 Cedar Court',
  NULL,
  '',
  'Cedar',
  'Court',
  '',
  'Bend',
  'OR',
  '97701',
  NOW() - INTERVAL '50 days',
  false,
  NOW() - INTERVAL '35 days',
  NULL,
  NULL,
  'CONVENTIONAL',
  'LAND',
  'ARRIVE',
  'SALE',
  'ACTIVE',
  true,
  'system',
  NOW(),
  NOW(),
  false
);

-- ============================================================================
-- 4. Create BUYER Parties
-- One buyer party per transaction, linked to users 1-5
-- ============================================================================

INSERT INTO brokerage.parties (
  id,
  brokerage_transaction_id,
  user_id,
  party_type,
  verified,
  enabled,
  created_by,
  created_at,
  updated_at,
  deleted
) VALUES
-- John Smith as buyer for Transaction 1
(
  '01936d1d-af6d-7e70-9f4e-d4e5f6a7b8c1',
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b1',  -- Transaction 1
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f1',  -- John Smith
  'BUYER',
  true,
  true,
  'system',
  NOW(),
  NOW(),
  false
),

-- Sarah Johnson as buyer for Transaction 2
(
  '01936d1d-af6d-7e70-9f4e-d4e5f6a7b8c2',
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b2',  -- Transaction 2
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f2',  -- Sarah Johnson
  'BUYER',
  true,
  true,
  'system',
  NOW(),
  NOW(),
  false
),

-- Michael Williams as buyer for Transaction 3
(
  '01936d1d-af6d-7e70-9f4e-d4e5f6a7b8c3',
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b3',  -- Transaction 3
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f3',  -- Michael Williams
  'BUYER',
  true,
  true,
  'system',
  NOW(),
  NOW(),
  false
),

-- Emily Brown as buyer for Transaction 4
(
  '01936d1d-af6d-7e70-9f4e-d4e5f6a7b8c4',
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b4',  -- Transaction 4
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f4',  -- Emily Brown
  'BUYER',
  true,
  true,
  'system',
  NOW(),
  NOW(),
  false
),

-- David Jones as buyer for Transaction 5
(
  '01936d1d-af6d-7e70-9f4e-d4e5f6a7b8c5',
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b5',  -- Transaction 5
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f5',  -- David Jones
  'BUYER',
  true,
  true,
  'system',
  NOW(),
  NOW(),
  false
);

-- ============================================================================
-- 5. Create Transaction Agreements (transitive data)
-- One agreement per transaction with the buyer agent
-- ============================================================================

INSERT INTO brokerage.brokerage_transaction_agreements (
  id,
  agent_id,
  transaction_id,
  transaction_agreement_status,
  start_date,
  end_date,
  data,
  signed_at,
  created_by,
  created_at,
  updated_at,
  deleted
) VALUES
-- Agreement for Transaction 1 with Amanda Garcia
(
  '01936d1e-bf7e-7f80-8f5e-e5f6a7b8c9d1',
  '01936d1b-8d4b-7c50-9f3e-b2c3d4e5f6a1',  -- Amanda Garcia
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b1',  -- Transaction 1
  'UNDER_CONTRACT',
  NOW() - INTERVAL '15 days',
  NOW() + INTERVAL '45 days',
  '{"commission": "3%", "terms": "Standard buyer agreement"}',
  NOW() - INTERVAL '15 days',
  'system',
  NOW(),
  NOW(),
  false
),

-- Agreement for Transaction 2 with Lisa Rodriguez
(
  '01936d1e-bf7e-7f80-8f5e-e5f6a7b8c9d2',
  '01936d1b-8d4b-7c50-9f3e-b2c3d4e5f6a3',  -- Lisa Rodriguez
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b2',  -- Transaction 2
  'ACTIVE',
  NOW() - INTERVAL '20 days',
  NOW() + INTERVAL '40 days',
  '{"commission": "2.5%", "terms": "FHA financing contingency"}',
  NOW() - INTERVAL '20 days',
  'system',
  NOW(),
  NOW(),
  false
),

-- Agreement for Transaction 3 with Karen Miller
(
  '01936d1e-bf7e-7f80-8f5e-e5f6a7b8c9d3',
  '01936d1b-8d4b-7c50-9f3e-b2c3d4e5f6a5',  -- Karen Miller
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b3',  -- Transaction 3
  'PENDING',
  NOW() - INTERVAL '40 days',
  NOW() + INTERVAL '20 days',
  '{"commission": "3%", "terms": "VA loan contingency"}',
  NULL,
  'system',
  NOW(),
  NOW(),
  false
),

-- Agreement for Transaction 4 with Robert Martinez
(
  '01936d1e-bf7e-7f80-8f5e-e5f6a7b8c9d4',
  '01936d1b-8d4b-7c50-9f3e-b2c3d4e5f6a2',  -- Robert Martinez
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b4',  -- Transaction 4
  'UNDER_CONTRACT',
  NOW() - INTERVAL '10 days',
  NOW() + INTERVAL '20 days',
  '{"commission": "2%", "terms": "Cash purchase, quick close"}',
  NOW() - INTERVAL '10 days',
  'system',
  NOW(),
  NOW(),
  false
),

-- Agreement for Transaction 5 with James Davis
(
  '01936d1e-bf7e-7f80-8f5e-e5f6a7b8c9d5',
  '01936d1b-8d4b-7c50-9f3e-b2c3d4e5f6a4',  -- James Davis
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b5',  -- Transaction 5
  'ACTIVE',
  NOW() - INTERVAL '35 days',
  NOW() + INTERVAL '25 days',
  '{"commission": "3%", "terms": "Land purchase, survey contingency"}',
  NOW() - INTERVAL '35 days',
  'system',
  NOW(),
  NOW(),
  false
);

-- ============================================================================
-- 6. Create BUYER_AGENT Parties
-- One buyer agent party per transaction, linked to the buyer_agent_id on each transaction
-- ============================================================================

INSERT INTO brokerage.parties (
  id,
  brokerage_transaction_id,
  user_id,
  party_type,
  verified,
  enabled,
  created_by,
  created_at,
  updated_at,
  deleted
) VALUES
-- Amanda Garcia as BUYER_AGENT for Transaction 1
(
  '01936d1f-c08f-7090-9f5e-f6a7b8c9d0e1',
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b1',  -- Transaction 1
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f6',  -- Amanda Garcia
  'BUYER_AGENT',
  true,
  true,
  'system',
  NOW(),
  NOW(),
  false
),

-- Lisa Rodriguez as BUYER_AGENT for Transaction 2
(
  '01936d1f-c08f-7090-9f5e-f6a7b8c9d0e3',
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b2',  -- Transaction 2
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f8',  -- Lisa Rodriguez
  'BUYER_AGENT',
  true,
  true,
  'system',
  NOW(),
  NOW(),
  false
),

-- Karen Miller as BUYER_AGENT for Transaction 3
(
  '01936d1f-c08f-7090-9f5e-f6a7b8c9d0e5',
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b3',  -- Transaction 3
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f0',  -- Karen Miller
  'BUYER_AGENT',
  true,
  true,
  'system',
  NOW(),
  NOW(),
  false
),

-- Robert Martinez as BUYER_AGENT for Transaction 4
(
  '01936d1f-c08f-7090-9f5e-f6a7b8c9d0e6',
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b4',  -- Transaction 4
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f7',  -- Robert Martinez
  'BUYER_AGENT',
  true,
  true,
  'system',
  NOW(),
  NOW(),
  false
),

-- James Davis as BUYER_AGENT for Transaction 5
(
  '01936d1f-c08f-7090-9f5e-f6a7b8c9d0e8',
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b5',  -- Transaction 5
  '01936d1a-7c3a-7b40-8f2e-a1b2c3d4e5f9',  -- James Davis
  'BUYER_AGENT',
  true,
  true,
  'system',
  NOW(),
  NOW(),
  false
);

-- ============================================================================
-- 7. Create Transaction Documents
-- Various documents associated with transactions
-- ============================================================================

INSERT INTO brokerage.brokerage_transaction_documents (
  id,
  transaction_id,
  document_id,
  document_name,
  document_type_id,
  created_by,
  created_at,
  updated_at,
  deleted
) VALUES
-- Documents for Transaction 1
(
  '01936d20-d1a0-7fa0-8f6e-a7b8c9d0e1f1',
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b1',  -- Transaction 1
  'DOC-2024-001',
  'Buyer Agency Agreement',
  (SELECT id FROM documents.document_types WHERE document_type_code = 'BUYER_AGENCY_AGREEMENT'),
  'system',
  NOW(),
  NOW(),
  false
),
(
  '01936d20-d1a0-7fa0-8f6e-a7b8c9d0e1f2',
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b1',  -- Transaction 1
  'DOC-2024-002',
  'Buyer Agency Agreement',
  (SELECT id FROM documents.document_types WHERE document_type_code = 'BUYER_AGENCY_AGREEMENT'),
  'system',
  NOW(),
  NOW(),
  false
),
(
  '01936d20-d1a0-7fa0-8f6e-a7b8c9d0e1f3',
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b1',  -- Transaction 1
  'DOC-2024-003',
  'Buyer Agency Agreement',
  (SELECT id FROM documents.document_types WHERE document_type_code = 'BUYER_AGENCY_AGREEMENT'),
  'system',
  NOW(),
  NOW(),
  false
),

-- Documents for Transaction 2
(
  '01936d20-d1a0-7fa0-8f6e-a7b8c9d0e1f4',
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b2',  -- Transaction 2
  'DOC-2024-004',
  'Buyer Agency Agreement',
  (SELECT id FROM documents.document_types WHERE document_type_code = 'BUYER_AGENCY_AGREEMENT'),
  'system',
  NOW(),
  NOW(),
  false
),
(
  '01936d20-d1a0-7fa0-8f6e-a7b8c9d0e1f5',
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b2',  -- Transaction 2
  'DOC-2024-005',
  'Buyer Agency Agreement',
  (SELECT id FROM documents.document_types WHERE document_type_code = 'BUYER_AGENCY_AGREEMENT'),
  'system',
  NOW(),
  NOW(),
  false
),

-- Documents for Transaction 3
(
  '01936d20-d1a0-7fa0-8f6e-a7b8c9d0e1f6',
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b3',  -- Transaction 3
  'DOC-2024-006',
  'Buyer Agency Agreement',
  (SELECT id FROM documents.document_types WHERE document_type_code = 'BUYER_AGENCY_AGREEMENT'),
  'system',
  NOW(),
  NOW(),
  false
),
(
  '01936d20-d1a0-7fa0-8f6e-a7b8c9d0e1f7',
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b3',  -- Transaction 3
  'DOC-2024-007',
  'Buyer Agency Agreement',
  (SELECT id FROM documents.document_types WHERE document_type_code = 'BUYER_AGENCY_AGREEMENT'),
  'system',
  NOW(),
  NOW(),
  false
),

-- Documents for Transaction 4
(
  '01936d20-d1a0-7fa0-8f6e-a7b8c9d0e1f8',
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b4',  -- Transaction 4
  'DOC-2024-008',
  'Buyer Agency Agreement',
  (SELECT id FROM documents.document_types WHERE document_type_code = 'BUYER_AGENCY_AGREEMENT'),
  'system',
  NOW(),
  NOW(),
  false
),
(
  '01936d20-d1a0-7fa0-8f6e-a7b8c9d0e1f9',
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b4',  -- Transaction 4
  'DOC-2024-009',
  'Buyer Agency Agreement',
  (SELECT id FROM documents.document_types WHERE document_type_code = 'BUYER_AGENCY_AGREEMENT'),
  'system',
  NOW(),
  NOW(),
  false
),

-- Documents for Transaction 5
(
  '01936d20-d1a0-7fa0-8f6e-a7b8c9d0e1f0',
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b5',  -- Transaction 5
  'DOC-2024-010',
  'Buyer Agency Agreement',
  (SELECT id FROM documents.document_types WHERE document_type_code = 'BUYER_AGENCY_AGREEMENT'),
  'system',
  NOW(),
  NOW(),
  false
),
(
  '01936d20-d1a0-7fa0-8f6e-a7b8c9d0e1fa',
  '01936d1c-9e5c-7d60-8f3e-c3d4e5f6a7b5',  -- Transaction 5
  'DOC-2024-011',
  'Buyer Agency Agreement',
  (SELECT id FROM documents.document_types WHERE document_type_code = 'BUYER_AGENCY_AGREEMENT'),
  'system',
  NOW(),
  NOW(),
  false
);

-- ============================================================================
-- Summary of Created Data
-- ============================================================================
-- 11 Users:
--   - Users 1-5: Buyers (John Smith, Sarah Johnson, Michael Williams, Emily Brown, David Jones)
--   - Users 6-11: Agents (Gregg Bolinger, Benjamin Greijn-Lautier, Raudel Valdes Arias, John Schearer, Brennan Christien, Drew Dennis)
--
-- 11 User Profiles (one per user):
--   - Each profile includes an address matching the user's general location
--   - Profiles include preferred_username, gender, birthday, and locale
--
-- 6 Agents (linked to users 6-11):
--   - Each agent has their own agent record
--
-- 5 Transactions:
--   - Each has a buyer agent and seller agent
--   - Each has different property type and status
--   - Addresses in Portland, Seattle, Eugene, Salem, and Bend
--
-- 10 Parties (linked to transactions):
--   - 5 BUYER parties (users 1-5, one per transaction)
--   - 5 BUYER_AGENT parties (agents from users 6-11, one per transaction)
--   - Every transaction has exactly TWO parties: one BUYER and one BUYER_AGENT
--   - All parties linked to users in auth.auth_users table
--
-- 5 Transaction Agreements:
--   - One agreement per transaction with the buyer agent
--   - Different statuses (UNDER_CONTRACT, ACTIVE, PENDING)
--
-- 11 Transaction Documents:
--   - Purchase agreements, disclosures, inspections
--   - Financing documents (loan approvals, pre-approvals)
--   - Title reports, surveys, and offers
--   - Documents spread across all 5 transactions
-- ============================================================================
