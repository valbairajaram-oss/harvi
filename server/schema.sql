CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  login_id VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('super_admin', 'admin', 'user') NOT NULL DEFAULT 'user',
  permissions JSON NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS customers (
  id CHAR(36) PRIMARY KEY,
  owner_user_id CHAR(36) NOT NULL,
  name VARCHAR(160) NOT NULL,
  mobile VARCHAR(15) NOT NULL UNIQUE,
  alternate_mobile VARCHAR(15) NULL,
  village VARCHAR(120) NULL,
  address TEXT NULL,
  birth_date DATE NULL,
  anniversary_date DATE NULL,
  pan_number VARCHAR(20) NULL,
  aadhaar_number VARCHAR(16) NULL,
  business_tags JSON NOT NULL,
  notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_customers_name (name),
  INDEX idx_customers_village (village),
  INDEX idx_customers_pan (pan_number),
  INDEX idx_customers_aadhaar (aadhaar_number),
  INDEX idx_customers_owner (owner_user_id),
  CONSTRAINT fk_customers_owner FOREIGN KEY (owner_user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS visits (
  id CHAR(36) PRIMARY KEY,
  customer_id CHAR(36) NOT NULL,
  created_by_user_id CHAR(36) NOT NULL,
  business_type ENUM('LIC', 'Mutual Fund', 'Vehicle Insurance', 'General') NOT NULL DEFAULT 'General',
  interaction_type ENUM('In-Person Visit', 'Phone Call', 'WhatsApp', 'Note') NOT NULL DEFAULT 'Note',
  visited_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  discussion_notes TEXT NOT NULL,
  reminder_at DATETIME NULL,
  reminder_type ENUM('Call', 'Follow-Up', 'Remember') NULL,
  followup_note TEXT NULL,
  followup_status ENUM('pending', 'completed', 'rescheduled') NOT NULL DEFAULT 'pending',
  alarm_status ENUM('pending', 'confirmed', 'snoozed') NOT NULL DEFAULT 'pending',
  alarm_confirmed_at DATETIME NULL,
  INDEX idx_visits_customer_latest (customer_id, visited_at DESC),
  INDEX idx_visits_reminder (reminder_at, alarm_status),
  CONSTRAINT fk_visits_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  CONSTRAINT fk_visits_user FOREIGN KEY (created_by_user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS portfolios (
  id CHAR(36) PRIMARY KEY,
  customer_id CHAR(36) NOT NULL,
  holder_name VARCHAR(160) NULL,
  business_type ENUM('LIC', 'Mutual Fund', 'Vehicle Insurance') NOT NULL,
  reference_number VARCHAR(100) NOT NULL,
  plan_or_fund_name VARCHAR(160) NULL,
  amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  sum_assured DECIMAL(14, 2) NULL,
  nominee_name VARCHAR(160) NULL,
  frequency ENUM('monthly', 'quarterly', 'half_yearly', 'yearly', 'one_time') NOT NULL DEFAULT 'yearly',
  start_date DATE NULL,
  paid_upto_date DATE NULL,
  due_date DATE NOT NULL,
  expiry_date DATE NULL,
  is_sip_topup_eligible BOOLEAN NOT NULL DEFAULT FALSE,
  meta_details JSON NULL,
  status ENUM('paid', 'due_soon', 'in_grace', 'overdue', 'lapsed', 'matured', 'closed', 'active') NOT NULL DEFAULT 'paid',
  last_paid_date DATE NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_portfolios_customer (customer_id),
  INDEX idx_portfolios_due (due_date, status),
  CONSTRAINT fk_portfolios_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS payment_logs (
  id CHAR(36) PRIMARY KEY,
  portfolio_id CHAR(36) NOT NULL,
  paid_date DATE NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  remarks VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_payment_portfolio FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS message_templates (
  id CHAR(36) PRIMARY KEY,
  business_type ENUM('LIC', 'Mutual Fund', 'Vehicle Insurance', 'Birthday', 'Anniversary') NOT NULL,
  language ENUM('gu', 'en') NOT NULL DEFAULT 'gu',
  title VARCHAR(120) NOT NULL,
  body_template TEXT NOT NULL,
  payment_steps TEXT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS customer_documents (
  id CHAR(36) PRIMARY KEY,
  customer_id CHAR(36) NOT NULL,
  uploaded_by_user_id CHAR(36) NOT NULL,
  document_type ENUM('PAN Card', 'Aadhaar Card', 'Photo', 'Policy Copy', 'KYC / Cheque', 'RC / Vehicle', 'Other') NOT NULL DEFAULT 'Other',
  document_title VARCHAR(160) NOT NULL,
  document_number VARCHAR(60) NULL,
  file_name VARCHAR(255) NOT NULL,
  file_type VARCHAR(120) NOT NULL,
  file_size INT NOT NULL DEFAULT 0,
  storage_path VARCHAR(255) NOT NULL,
  notes VARCHAR(255) NULL,
  uploaded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_docs_customer_latest (customer_id, uploaded_at DESC),
  CONSTRAINT fk_docs_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  CONSTRAINT fk_docs_user FOREIGN KEY (uploaded_by_user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS app_settings (
  id VARCHAR(36) PRIMARY KEY,
  call_reminder_advance_days INT NOT NULL DEFAULT 1,
  birthday_advance_days INT NOT NULL DEFAULT 1,
  due_alert_days_lic INT NOT NULL DEFAULT 30,
  due_alert_days_sip INT NOT NULL DEFAULT 5,
  default_language ENUM('gu', 'en') NOT NULL DEFAULT 'gu',
  alarm_tone VARCHAR(64) NOT NULL DEFAULT 'chime',
  updated_by CHAR(36) NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ledger_entries (
  id CHAR(36) PRIMARY KEY,
  created_by_user_id CHAR(36) NOT NULL,
  entry_type ENUM('income', 'expense') NOT NULL DEFAULT 'expense',
  category VARCHAR(100) NOT NULL,
  title VARCHAR(180) NOT NULL,
  amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  payment_mode ENUM('Cash', 'UPI', 'Bank') NOT NULL DEFAULT 'Cash',
  entry_date DATE NOT NULL,
  notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_ledger_date (entry_date DESC),
  INDEX idx_ledger_type_cat (entry_type, category),
  CONSTRAINT fk_ledger_user FOREIGN KEY (created_by_user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS farm_seasons (
  id CHAR(36) PRIMARY KEY,
  created_by_user_id CHAR(36) NOT NULL,
  season_name VARCHAR(120) NOT NULL,
  farm_name VARCHAR(120) NOT NULL,
  crop_name VARCHAR(120) NULL,
  bhagiya_name VARCHAR(120) NOT NULL,
  bhagiya_mobile VARCHAR(15) NULL,
  bhagiya_share_percent DECIMAL(5, 2) NOT NULL DEFAULT 25.00,
  status ENUM('active', 'settled') NOT NULL DEFAULT 'active',
  notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_farm_season_user FOREIGN KEY (created_by_user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS farm_entries (
  id CHAR(36) PRIMARY KEY,
  season_id CHAR(36) NOT NULL,
  entry_type ENUM('expense', 'income', 'upad') NOT NULL DEFAULT 'expense',
  category VARCHAR(100) NOT NULL,
  paid_by ENUM('owner', 'bhagiya', 'shared') NOT NULL DEFAULT 'owner',
  quantity_note VARCHAR(120) NULL,
  amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  entry_date DATE NOT NULL,
  notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_farm_entry_season_date (season_id, entry_date DESC),
  CONSTRAINT fk_farm_entry_season FOREIGN KEY (season_id) REFERENCES farm_seasons(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS relatives (
  id CHAR(36) PRIMARY KEY,
  created_by_user_id CHAR(36) NOT NULL,
  name VARCHAR(160) NOT NULL,
  mobile VARCHAR(15) NULL,
  relation VARCHAR(80) NOT NULL DEFAULT 'અન્ય',
  village VARCHAR(120) NULL,
  address TEXT NULL,
  family_members_count INT NOT NULL DEFAULT 1,
  invite_mode VARCHAR(40) NOT NULL DEFAULT 'કંકોત્રી રૂબરૂ',
  group_tag VARCHAR(40) NOT NULL DEFAULT 'Regular',
  is_invited BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_relatives_name (name),
  INDEX idx_relatives_village (village),
  INDEX idx_relatives_relation (relation),
  CONSTRAINT fk_relatives_user FOREIGN KEY (created_by_user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS web_products (
  id CHAR(36) PRIMARY KEY,
  category VARCHAR(80) NOT NULL,
  title VARCHAR(180) NOT NULL,
  short_description VARCHAR(500) NOT NULL,
  full_details TEXT NOT NULL,
  benefits JSON NOT NULL,
  image_url VARCHAR(500) NULL,
  badge VARCHAR(80) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_web_products_cat (category, is_active, sort_order)
);

CREATE TABLE IF NOT EXISTS admin_todos (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  title VARCHAR(255) NOT NULL,
  notes TEXT NULL,
  priority ENUM('low', 'medium', 'high') NOT NULL DEFAULT 'medium',
  due_date DATE NULL,
  is_done BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_todos_user_done (user_id, is_done, created_at DESC)
);
