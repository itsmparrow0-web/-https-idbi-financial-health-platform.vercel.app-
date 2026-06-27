-- IDBI AI Financial Health Platform - Supabase Database Schema
-- Run this script in your Supabase SQL Editor to initialize the database tables.

-- Disable triggers and drop tables if they exist to allow clean recreations
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS approvals CASCADE;
DROP TABLE IF EXISTS ai_credit_reports CASCADE;
DROP TABLE IF EXISTS financial_reports CASCADE;
DROP TABLE IF EXISTS upi_transactions CASCADE;
DROP TABLE IF EXISTS invoices CASCADE;
DROP TABLE IF EXISTS bank_accounts CASCADE;
DROP TABLE IF EXISTS gst_records CASCADE;
DROP TABLE IF EXISTS uploaded_documents CASCADE;
DROP TABLE IF EXISTS applications CASCADE;
DROP TABLE IF EXISTS officers CASCADE;
DROP TABLE IF EXISTS company_profiles CASCADE;
DROP TABLE IF EXISTS companies CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS roles CASCADE;

-- 1. Create Roles Table
CREATE TABLE roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL
);

-- Insert central roles
INSERT INTO roles (name) VALUES ('msme'), ('officer'), ('admin');

-- 2. Create Users Profile Table (Links to auth.users created by Supabase Auth)
CREATE TABLE users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email VARCHAR(255) UNIQUE NOT NULL,
    role_id INTEGER REFERENCES roles(id) ON DELETE RESTRICT,
    active_status VARCHAR(50) DEFAULT 'active' CHECK (active_status IN ('active', 'suspended')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Create Companies Table
CREATE TABLE companies (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    legal_name VARCHAR(255) NOT NULL,
    sector VARCHAR(100),
    pan VARCHAR(10) UNIQUE,
    gst_number VARCHAR(15) UNIQUE,
    address TEXT,
    employees_count INTEGER DEFAULT 0,
    incorporation_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Create Company Profiles (Director KYC details)
CREATE TABLE company_profiles (
    id SERIAL PRIMARY KEY,
    company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE UNIQUE,
    director_name VARCHAR(255),
    director_aadhaar VARCHAR(12),
    director_pan VARCHAR(10),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Create Officers Table
CREATE TABLE officers (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE UNIQUE,
    name VARCHAR(255) NOT NULL,
    employee_id VARCHAR(50) UNIQUE NOT NULL,
    branch_name VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Create Applications Table (Loan requests)
CREATE TABLE applications (
    id SERIAL PRIMARY KEY,
    company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
    amount NUMERIC(15, 2) NOT NULL,
    tenure INTEGER NOT NULL, -- in months
    status VARCHAR(50) DEFAULT 'applied' CHECK (status IN ('applied', 'under_review', 'approved', 'rejected')),
    officer_id INTEGER REFERENCES officers(id) ON DELETE SET NULL,
    officer_comments TEXT,
    review_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Create Uploaded Documents Table
CREATE TABLE uploaded_documents (
    id SERIAL PRIMARY KEY,
    company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('gst', 'bank_stmt', 'upi', 'itr', 'bal_sheet', 'p_l', 'epfo', 'aadhaar', 'pan')),
    url TEXT,
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    size VARCHAR(50)
);

-- 8. Create GST Records Table
CREATE TABLE gst_records (
    id SERIAL PRIMARY KEY,
    company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
    period VARCHAR(7) NOT NULL, -- Format: YYYY-MM (e.g. '2026-05')
    gstr1_status VARCHAR(50) DEFAULT 'Filed',
    gstr3b_status VARCHAR(50) DEFAULT 'Filed',
    taxable_value NUMERIC(15, 2) NOT NULL,
    tax_amount NUMERIC(15, 2) NOT NULL
);

-- 9. Create Bank Accounts Table
CREATE TABLE bank_accounts (
    id SERIAL PRIMARY KEY,
    company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
    bank_name VARCHAR(255) NOT NULL,
    account_number VARCHAR(50) NOT NULL,
    ifsc VARCHAR(11) NOT NULL,
    account_type VARCHAR(50) DEFAULT 'Current',
    balance NUMERIC(15, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'INR'
);

-- Create Invoices Table
CREATE TABLE invoices (
    id SERIAL PRIMARY KEY,
    company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    date DATE NOT NULL,
    amount NUMERIC(15, 2) NOT NULL,
    status VARCHAR(10) CHECK (status IN ('paid', 'unpaid')),
    counterparty VARCHAR(255)
);

-- 10. Create UPI Transactions Table (Sub-ledger for cash flow analytics)
CREATE TABLE upi_transactions (
    id SERIAL PRIMARY KEY,
    bank_account_id INTEGER REFERENCES bank_accounts(id) ON DELETE CASCADE,
    txn_id VARCHAR(50) UNIQUE NOT NULL,
    date DATE NOT NULL,
    amount NUMERIC(15, 2) NOT NULL,
    type VARCHAR(10) CHECK (type IN ('credit', 'debit')),
    description TEXT
);

-- 11. Create Financial Reports Table (Stores credit diagnostic metrics)
CREATE TABLE financial_reports (
    id SERIAL PRIMARY KEY,
    company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
    liquidity_score INTEGER NOT NULL,
    stability_score INTEGER NOT NULL,
    compliance_score INTEGER NOT NULL,
    cashflow_score INTEGER NOT NULL,
    growth_score INTEGER NOT NULL,
    credit_behaviour_score INTEGER NOT NULL,
    final_score INTEGER NOT NULL,
    risk_level VARCHAR(10) CHECK (risk_level IN ('low', 'medium', 'high')),
    z_score NUMERIC(5, 2),
    z_score_classification VARCHAR(10) CHECK (z_score_classification IN ('distress', 'grey', 'safe')),
    profitability_ratio NUMERIC(5, 2), -- Net Profit Margin percentage
    debt_ratio NUMERIC(5, 2), -- Debt-to-Equity ratio
    calculated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 12. Create AI Credit Reports Table (Natural language strengths, weaknesses, and fraud flags)
CREATE TABLE ai_credit_reports (
    id SERIAL PRIMARY KEY,
    company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
    report_id INTEGER REFERENCES financial_reports(id) ON DELETE CASCADE,
    strengths TEXT[],
    weaknesses TEXT[],
    recommendations TEXT[],
    fraud_risk VARCHAR(50) DEFAULT 'Low Risk',
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 13. Create Approvals Table (Audit trails of credit decisions)
CREATE TABLE approvals (
    id SERIAL PRIMARY KEY,
    application_id INTEGER REFERENCES applications(id) ON DELETE CASCADE,
    officer_id INTEGER REFERENCES officers(id) ON DELETE RESTRICT,
    decision VARCHAR(50) CHECK (decision IN ('approved', 'rejected')),
    comments TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 14. Create Audit Logs Table (Full security tracking)
CREATE TABLE audit_logs (
    id SERIAL PRIMARY KEY,
    user_id UUID,
    email VARCHAR(255),
    role VARCHAR(50),
    action TEXT NOT NULL,
    browser VARCHAR(100),
    device VARCHAR(100),
    ip_address VARCHAR(50),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 15. Create Notifications Table
CREATE TABLE notifications (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create Performance Optimization Indexes
CREATE INDEX idx_users_role ON users(role_id);
CREATE INDEX idx_companies_user ON companies(user_id);
CREATE INDEX idx_company_profiles_company ON company_profiles(company_id);
CREATE INDEX idx_officers_user ON officers(user_id);
CREATE INDEX idx_applications_company ON applications(company_id);
CREATE INDEX idx_uploaded_documents_company ON uploaded_documents(company_id);
CREATE INDEX idx_gst_records_company ON gst_records(company_id);
CREATE INDEX idx_bank_accounts_company ON bank_accounts(company_id);
CREATE INDEX idx_upi_transactions_bank_account ON upi_transactions(bank_account_id);
CREATE INDEX idx_financial_reports_company ON financial_reports(company_id);
CREATE INDEX idx_ai_credit_reports_company ON ai_credit_reports(company_id);
CREATE INDEX idx_approvals_application ON approvals(application_id);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_invoices_company ON invoices(company_id);

-- Enable Row Level Security (RLS) on all tables
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE officers ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE uploaded_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE gst_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE upi_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_credit_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Create Permissive RLS Policies for hackathon demo compatibility
-- Note: In production, configure policies restricting access based on user role and company ownership.
CREATE POLICY "Allow public read roles" ON roles FOR SELECT USING (true);
CREATE POLICY "Allow public read/write users" ON users USING (true);
CREATE POLICY "Allow public read/write companies" ON companies USING (true);
CREATE POLICY "Allow public read/write company_profiles" ON company_profiles USING (true);
CREATE POLICY "Allow public read/write officers" ON officers USING (true);
CREATE POLICY "Allow public read/write applications" ON applications USING (true);
CREATE POLICY "Allow public read/write uploaded_documents" ON uploaded_documents USING (true);
CREATE POLICY "Allow public read/write gst_records" ON gst_records USING (true);
CREATE POLICY "Allow public read/write bank_accounts" ON bank_accounts USING (true);
CREATE POLICY "Allow public read/write invoices" ON invoices USING (true);
CREATE POLICY "Allow public read/write upi_transactions" ON upi_transactions USING (true);
CREATE POLICY "Allow public read/write financial_reports" ON financial_reports USING (true);
CREATE POLICY "Allow public read/write ai_credit_reports" ON ai_credit_reports USING (true);
CREATE POLICY "Allow public read/write approvals" ON approvals USING (true);
CREATE POLICY "Allow public read/write audit_logs" ON audit_logs USING (true);
CREATE POLICY "Allow public read/write notifications" ON notifications USING (true);
