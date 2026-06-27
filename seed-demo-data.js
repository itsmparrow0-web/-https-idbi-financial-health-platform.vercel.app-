import pg from 'pg';

const { Client } = pg;
const dbPassword = 'IDBI@2026Secure#987';
const connectionString = `postgresql://postgres:${encodeURIComponent(dbPassword)}@db.kuvthwxoptxgfpxabizh.supabase.co:5432/postgres`;

async function seed() {
  console.log('Connecting to PostgreSQL database to seed demo data...');
  const pgClient = new Client({ connectionString, ssl: { rejectUnauthorized: false } });
  
  try {
    await pgClient.connect();
    console.log('Connected to DB.');

    // Clean up existing records in public tables to avoid key conflicts
    console.log('Cleaning up existing public table records...');
    await pgClient.query(`
      TRUNCATE TABLE 
        public.approvals, 
        public.audit_logs, 
        public.notifications, 
        public.ai_credit_reports, 
        public.financial_reports, 
        public.upi_transactions, 
        public.invoices, 
        public.bank_accounts, 
        public.gst_records, 
        public.uploaded_documents, 
        public.applications, 
        public.officers, 
        public.company_profiles, 
        public.companies, 
        public.users 
      CASCADE;
    `);

    // 1. Insert public users
    console.log('Inserting public users...');
    const users = [
      { id: '11111111-1111-1111-1111-111111111111', email: 'vanguard.demo@idbi.com', role_id: 1 },
      { id: '22222222-2222-2222-2222-222222222222', email: 'karan.demo@idbi.com', role_id: 1 },
      { id: '33333333-3333-3333-3333-333333333333', email: 'apex.demo@idbi.com', role_id: 1 },
      { id: '44444444-4444-4444-4444-444444444444', email: 'officer.demo@idbi.com', role_id: 2 },
      { id: '55555555-5555-5555-5555-555555555555', email: 'admin.demo@idbi.com', role_id: 3 }
    ];
    for (const u of users) {
      await pgClient.query(
        'INSERT INTO public.users (id, email, role_id, active_status) VALUES ($1, $2, $3, $4)',
        [u.id, u.email, u.role_id, 'active']
      );
    }

    // 2. Insert Officer profile
    console.log('Inserting officer profile...');
    const officerRes = await pgClient.query(`
      INSERT INTO public.officers (user_id, name, employee_id, branch_name)
      VALUES ('44444444-4444-4444-4444-444444444444', 'Credit Officer Rajesh', 'IDBI_OFF_1049', 'IDBI Corporate Branch (0001)')
      RETURNING id
    `);
    const officerId = officerRes.rows[0].id;

    // 3. Seed Vanguard Tech Solutions (Vanguard)
    console.log('Seeding Vanguard Tech Solutions...');
    const vanguardCompRes = await pgClient.query(`
      INSERT INTO public.companies (user_id, name, legal_name, sector, pan, gst_number, address, employees_count, incorporation_date)
      VALUES (
        '11111111-1111-1111-1111-111111111111', 
        'Vanguard Tech Solutions Pvt Ltd', 
        'Vanguard Tech Solutions Private Limited', 
        'IT Services & Consulting', 
        'AADCV1234F', 
        '27AADCV1234F1Z8', 
        '401, Tech Park Towers, BKC, Mumbai - 400051, Maharashtra', 
        48, 
        '2018-10-14'
      ) RETURNING id
    `);
    const vanguardCompId = vanguardCompRes.rows[0].id;

    await pgClient.query(`
      INSERT INTO public.company_profiles (company_id, director_name, director_aadhaar, director_pan)
      VALUES ($1, 'Manish Kumar', '453210984321', 'AADCV1234F')
    `, [vanguardCompId]);

    const vanguardBankRes = await pgClient.query(`
      INSERT INTO public.bank_accounts (company_id, bank_name, account_number, ifsc, account_type, balance, currency)
      VALUES ($1, 'IDBI Bank Ltd', '0123104000009842', 'IBKL0000123', 'Current', 4523000.0, 'INR')
      RETURNING id
    `, [vanguardCompId]);
    const vanguardBankId = vanguardBankRes.rows[0].id;

    const vanguardUpi = [
      { txn_id: 'TXN1049281', date: '2026-06-01', amount: 45000, type: 'credit', description: 'UPI/Inward/ClientPay-A' },
      { txn_id: 'TXN1049282', date: '2026-06-03', amount: 15000, type: 'debit', description: 'UPI/Outward/Vendor-OfficeSupplies' },
      { txn_id: 'TXN1049283', date: '2026-06-05', amount: 125000, type: 'credit', description: 'UPI/Inward/Invoice-2491' },
      { txn_id: 'TXN1049284', date: '2026-06-08', amount: 3500, type: 'debit', description: 'UPI/Outward/Internet-BKC' },
      { txn_id: 'TXN1049285', date: '2026-06-10', amount: 98000, type: 'credit', description: 'UPI/Inward/ClientPay-B' },
      { txn_id: 'TXN1049286', date: '2026-06-12', amount: 24000, type: 'debit', description: 'UPI/Outward/SaaS-AWSCloud' },
      { txn_id: 'TXN1049287', date: '2026-06-15', amount: 350000, type: 'credit', description: 'UPI/Inward/Milestone-Vanguard' },
      { txn_id: 'TXN1049288', date: '2026-06-18', amount: 8000, type: 'debit', description: 'UPI/Outward/Refreshments' },
      { txn_id: 'TXN1049289', date: '2026-06-20', amount: 180000, type: 'credit', description: 'UPI/Inward/Invoice-2503' },
      { txn_id: 'TXN1049290', date: '2026-06-22', amount: 12000, type: 'debit', description: 'UPI/Outward/Electricity-BKC' },
      { txn_id: 'TXN1049291', date: '2026-06-24', amount: 50000, type: 'credit', description: 'UPI/Inward/ClientPay-C' }
    ];
    for (const t of vanguardUpi) {
      await pgClient.query(`
        INSERT INTO public.upi_transactions (bank_account_id, txn_id, date, amount, type, description)
        VALUES ($1, $2, $3, $4, $5, $6)
      `, [vanguardBankId, t.txn_id, t.date, t.amount, t.type, t.description]);
    }

    const vanguardInvoices = [
      { invoice_number: 'INV-2026-001', date: '2026-05-02', amount: 150000, status: 'paid', counterparty: 'Tata Consultancy' },
      { invoice_number: 'INV-2026-002', date: '2026-05-10', amount: 320000, status: 'paid', counterparty: 'Reliance Retail' },
      { invoice_number: 'INV-2026-003', date: '2026-05-18', amount: 98000, status: 'paid', counterparty: 'Adani Ports' },
      { invoice_number: 'INV-2026-004', date: '2026-06-01', amount: 45000, status: 'paid', counterparty: 'HDFC Securities' },
      { invoice_number: 'INV-2026-005', date: '2026-06-05', amount: 125000, status: 'paid', counterparty: 'Flipkart Logistics' },
      { invoice_number: 'INV-2026-006', date: '2026-06-10', amount: 98000, status: 'paid', counterparty: 'Infosys Corp' },
      { invoice_number: 'INV-2026-007', date: '2026-06-15', amount: 350000, status: 'paid', counterparty: 'Wipro Limited' },
      { invoice_number: 'INV-2026-008', date: '2026-06-20', amount: 180000, status: 'paid', counterparty: 'HCL Technologies' },
      { invoice_number: 'INV-2026-009', date: '2026-06-22', amount: 110000, status: 'unpaid', counterparty: 'Cognizant India' },
      { invoice_number: 'INV-2026-010', date: '2026-06-24', amount: 220000, status: 'unpaid', counterparty: 'Tech Mahindra' }
    ];
    for (const i of vanguardInvoices) {
      await pgClient.query(`
        INSERT INTO public.invoices (company_id, invoice_number, date, amount, status, counterparty)
        VALUES ($1, $2, $3, $4, $5, $6)
      `, [vanguardCompId, i.invoice_number, i.date, i.amount, i.status, i.counterparty]);
    }

    const vanguardGst = [
      { period: '2025-12', taxable_value: 1200000, tax_amount: 216000 },
      { period: '2026-01', taxable_value: 1450000, tax_amount: 261000 },
      { period: '2026-02', taxable_value: 1100000, tax_amount: 198000 },
      { period: '2026-03', taxable_value: 1650000, tax_amount: 297000 },
      { period: '2026-04', taxable_value: 1550000, tax_amount: 279000 },
      { period: '2026-05', taxable_value: 1800000, tax_amount: 324000 }
    ];
    for (const g of vanguardGst) {
      await pgClient.query(`
        INSERT INTO public.gst_records (company_id, period, taxable_value, tax_amount)
        VALUES ($1, $2, $3, $4)
      `, [vanguardCompId, g.period, g.taxable_value, g.tax_amount]);
    }

    const vanguardDocs = [
      { name: 'PAN_Card_Vanguard.pdf', type: 'pan', size: '420 KB', url: '#' },
      { name: 'Aadhaar_Kumar_Director.pdf', type: 'aadhaar', size: '850 KB', url: '#' },
      { name: 'GSTR_3B_Filing_May2026.pdf', type: 'gst_return', size: '1.2 MB', url: '#' },
      { name: 'Vanguard_BankStatement_Q1.pdf', type: 'bank_statement', size: '3.4 MB', url: '#' }
    ];
    for (const d of vanguardDocs) {
      await pgClient.query(`
        INSERT INTO public.uploaded_documents (company_id, name, type, size, url)
        VALUES ($1, $2, $3, $4, $5)
      `, [vanguardCompId, d.name, d.type, d.size, d.url]);
    }

    const vanguardRepRes = await pgClient.query(`
      INSERT INTO public.financial_reports (
        company_id, liquidity_score, stability_score, compliance_score, 
        cashflow_score, growth_score, credit_behaviour_score, final_score, 
        risk_level, z_score, z_score_classification, profitability_ratio, debt_ratio
      ) VALUES ($1, 82, 85, 95, 88, 78, 80, 85, 'low', 3.12, 'safe', 14.5, 0.32)
      RETURNING id
    `, [vanguardCompId]);
    const vanguardRepId = vanguardRepRes.rows[0].id;

    await pgClient.query(`
      INSERT INTO public.ai_credit_reports (company_id, report_id, strengths, weaknesses, recommendations, fraud_risk)
      VALUES (
        $1, $2, 
        ARRAY['Outstanding compliance history: 100% on-time filings for GST & EPFO returns.', 'Strong Liquidity Cushion: Current assets cover liabilities by 1.84x.', 'Conservative Capital Structure: Debt-to-Equity is low at 0.32x.'],
        ARRAY['GST turnover metrics indicate minor growth plateaus over last quarter.', 'Accounts receivable holds ₹3.3 Lakhs in pending unpaid collections.'],
        ARRAY['Maintain compliance discipline to qualify for premium corporate lending programs.', 'Leverage invoice factoring to liquidate outstanding receivables.'],
        'Low Risk'
      )
    `, [vanguardCompId, vanguardRepId]);

    await pgClient.query(`
      INSERT INTO public.applications (company_id, amount, tenure, status, officer_id)
      VALUES ($1, 2500000, 36, 'under_review', $2)
    `, [vanguardCompId, officerId]);


    // 4. Seed Karan Textiles (Karan)
    console.log('Seeding Karan Textiles...');
    const karanCompRes = await pgClient.query(`
      INSERT INTO public.companies (user_id, name, legal_name, sector, pan, gst_number, address, employees_count, incorporation_date)
      VALUES (
        '22222222-2222-2222-2222-222222222222', 
        'Karan Textiles', 
        'Karan Textiles Private Limited', 
        'Wholesale Trade', 
        'KTEXL8834D', 
        '27KTEXL8834D1Z2', 
        '12, Textile Market Gali, Surat - 395003, Gujarat', 
        85, 
        '2015-06-20'
      ) RETURNING id
    `);
    const karanCompId = karanCompRes.rows[0].id;

    await pgClient.query(`
      INSERT INTO public.company_profiles (company_id, director_name, director_aadhaar, director_pan)
      VALUES ($1, 'Karan Shah', '890432109843', 'KTEXL8834D')
    `, [karanCompId]);

    const karanBankRes = await pgClient.query(`
      INSERT INTO public.bank_accounts (company_id, bank_name, account_number, ifsc, account_type, balance, currency)
      VALUES ($1, 'IDBI Bank Ltd', '0123104000004523', 'IBKL0000123', 'Current', 642000.0, 'INR')
      RETURNING id
    `, [karanCompId]);
    const karanBankId = karanBankRes.rows[0].id;

    const karanUpi = [
      { txn_id: 'TXN2049281', date: '2026-06-01', amount: 80000, type: 'credit', description: 'UPI/Inward/ClientPay-Surat' },
      { txn_id: 'TXN2049282', date: '2026-06-04', amount: 120000, type: 'debit', description: 'UPI/Outward/Weaving-Vendor' },
      { txn_id: 'TXN2049283', date: '2026-06-07', amount: 95000, type: 'credit', description: 'UPI/Inward/Cotton-Sales' },
      { txn_id: 'TXN2049284', date: '2026-06-11', amount: 15000, type: 'debit', description: 'UPI/Outward/Transport-Local' },
      { txn_id: 'TXN2049285', date: '2026-06-14', amount: 75000, type: 'credit', description: 'UPI/Inward/Yarn-Client' },
      { txn_id: 'TXN2049286', date: '2026-06-17', amount: 200000, type: 'debit', description: 'UPI/Outward/Dyeing-Unit' },
      { txn_id: 'TXN2049287', date: '2026-06-20', amount: 50000, type: 'credit', description: 'UPI/Inward/Retailer-B2B' },
      { txn_id: 'TXN2049288', date: '2026-06-23', amount: 38000, type: 'debit', description: 'UPI/Outward/Electricity-Mill' }
    ];
    for (const t of karanUpi) {
      await pgClient.query(`
        INSERT INTO public.upi_transactions (bank_account_id, txn_id, date, amount, type, description)
        VALUES ($1, $2, $3, $4, $5, $6)
      `, [karanBankId, t.txn_id, t.date, t.amount, t.type, t.description]);
    }

    const karanInvoices = [
      { invoice_number: 'INV-KT-001', date: '2026-05-01', amount: 240000, status: 'paid', counterparty: 'Arvind Mills' },
      { invoice_number: 'INV-KT-002', date: '2026-05-15', amount: 180000, status: 'paid', counterparty: 'Raymonds Ltd' },
      { invoice_number: 'INV-KT-003', date: '2026-06-02', amount: 350000, status: 'unpaid', counterparty: 'Vardhman Group' },
      { invoice_number: 'INV-KT-004', date: '2026-06-10', amount: 480000, status: 'unpaid', counterparty: 'Bombay Dyeing' },
      { invoice_number: 'INV-KT-005', date: '2026-06-18', amount: 150000, status: 'unpaid', counterparty: 'FabIndia Retail' }
    ];
    for (const i of karanInvoices) {
      await pgClient.query(`
        INSERT INTO public.invoices (company_id, invoice_number, date, amount, status, counterparty)
        VALUES ($1, $2, $3, $4, $5, $6)
      `, [karanCompId, i.invoice_number, i.date, i.amount, i.status, i.counterparty]);
    }

    const karanGst = [
      { period: '2025-12', taxable_value: 850000, tax_amount: 42500 },
      { period: '2026-01', taxable_value: 920000, tax_amount: 46000 },
      { period: '2026-02', taxable_value: 780000, tax_amount: 39000 },
      { period: '2026-03', taxable_value: 1050000, tax_amount: 52500 },
      { period: '2026-04', taxable_value: 620000, tax_amount: 31000 },
      { period: '2026-05', taxable_value: 980000, tax_amount: 49000 }
    ];
    for (const g of karanGst) {
      await pgClient.query(`
        INSERT INTO public.gst_records (company_id, period, taxable_value, tax_amount)
        VALUES ($1, $2, $3, $4)
      `, [karanCompId, g.period, g.taxable_value, g.tax_amount]);
    }

    const karanDocs = [
      { name: 'PAN_Card_KaranTextiles.pdf', type: 'pan', size: '380 KB', url: '#' },
      { name: 'Aadhaar_Karan_Shah.pdf', type: 'aadhaar', size: '720 KB', url: '#' },
      { name: 'GSTR_3B_KaranTextiles_May.pdf', type: 'gst_return', size: '1.1 MB', url: '#' },
      { name: 'Karan_BankStatement_Q1.pdf', type: 'bank_statement', size: '2.8 MB', url: '#' }
    ];
    for (const d of karanDocs) {
      await pgClient.query(`
        INSERT INTO public.uploaded_documents (company_id, name, type, size, url)
        VALUES ($1, $2, $3, $4, $5)
      `, [karanCompId, d.name, d.type, d.size, d.url]);
    }

    const karanRepRes = await pgClient.query(`
      INSERT INTO public.financial_reports (
        company_id, liquidity_score, stability_score, compliance_score, 
        cashflow_score, growth_score, credit_behaviour_score, final_score, 
        risk_level, z_score, z_score_classification, profitability_ratio, debt_ratio
      ) VALUES ($1, 62, 70, 68, 65, 72, 74, 68, 'medium', 1.95, 'grey', 7.2, 0.85)
      RETURNING id
    `, [karanCompId]);
    const karanRepId = karanRepRes.rows[0].id;

    await pgClient.query(`
      INSERT INTO public.ai_credit_reports (company_id, report_id, strengths, weaknesses, recommendations, fraud_risk)
      VALUES (
        $1, $2, 
        ARRAY['Established business tenure: over 10 years of operations in wholesale textiles.', 'Clean owner CIBIL history: personal credit score is healthy at 740.'],
        ARRAY['Filing delay: GSTR-3B filings delayed in 2 of the last 6 cycles.', 'Elevated debtor outstanding: accounts receivables make up 45% of monthly revenue.'],
        ARRAY['Establish strict Net-30 credit limits with retail counterparties.', 'Settle tax filing lags immediately to prevent further scoring penalties.'],
        'Medium Risk'
      )
    `, [karanCompId, karanRepId]);

    await pgClient.query(`
      INSERT INTO public.applications (company_id, amount, tenure, status, officer_id)
      VALUES ($1, 4500000, 48, 'under_review', $2)
    `, [karanCompId, officerId]);


    // 5. Seed Apex Logistics (Apex)
    console.log('Seeding Apex Logistics...');
    const apexCompRes = await pgClient.query(`
      INSERT INTO public.companies (user_id, name, legal_name, sector, pan, gst_number, address, employees_count, incorporation_date)
      VALUES (
        '33333333-3333-3333-3333-333333333333', 
        'Apex Logistics', 
        'Apex Logistics Private Limited', 
        'Transportation & Logistics', 
        'APEXL2931K', 
        '27APEXL2931K1Z5', 
        'Plot 45, Sector 12, Vashi, Navi Mumbai - 400703, Maharashtra', 
        140, 
        '2021-04-18'
      ) RETURNING id
    `);
    const apexCompId = apexCompRes.rows[0].id;

    await pgClient.query(`
      INSERT INTO public.company_profiles (company_id, director_name, director_aadhaar, director_pan)
      VALUES ($1, 'Amit Patel', '123456789012', 'APEXL2931K')
    `, [apexCompId]);

    const apexBankRes = await pgClient.query(`
      INSERT INTO public.bank_accounts (company_id, bank_name, account_number, ifsc, account_type, balance, currency)
      VALUES ($1, 'IDBI Bank Ltd', '0123104000002931', 'IBKL0000123', 'Current', 28000.0, 'INR')
      RETURNING id
    `, [apexCompId]);
    const apexBankId = apexBankRes.rows[0].id;

    const apexUpi = [
      { txn_id: 'TXN3049281', date: '2026-06-01', amount: 150000, type: 'credit', description: 'UPI/Inward/Client-Transit' },
      { txn_id: 'TXN3049282', date: '2026-06-03', amount: 80000, type: 'debit', description: 'UPI/Outward/Fuel-Station' },
      { txn_id: 'TXN3049283', date: '2026-06-06', amount: 120000, type: 'debit', description: 'UPI/Outward/Toll-Tax' },
      { txn_id: 'TXN3049284', date: '2026-06-10', amount: 45000, type: 'debit', description: 'UPI/Outward/Loan-EMI-Vehicle' },
      { txn_id: 'TXN3049285', date: '2026-06-14', amount: 90000, type: 'debit', description: 'UPI/Outward/Driver-Wages' },
      { txn_id: 'TXN3049286', date: '2026-06-18', amount: 13000, type: 'debit', description: 'UPI/Outward/Bounced-Charge' },
      { txn_id: 'TXN3049287', date: '2026-06-21', amount: 65000, type: 'credit', description: 'UPI/Inward/Spot-Load' },
      { txn_id: 'TXN3049288', date: '2026-06-24', amount: 42000, type: 'debit', description: 'UPI/Outward/Maintenance-Repair' }
    ];
    for (const t of apexUpi) {
      await pgClient.query(`
        INSERT INTO public.upi_transactions (bank_account_id, txn_id, date, amount, type, description)
        VALUES ($1, $2, $3, $4, $5, $6)
      `, [apexBankId, t.txn_id, t.date, t.amount, t.type, t.description]);
    }

    const apexInvoices = [
      { invoice_number: 'INV-AL-001', date: '2026-05-05', amount: 520000, status: 'unpaid', counterparty: 'BlueDart Logistics' },
      { invoice_number: 'INV-AL-002', date: '2026-05-18', amount: 650000, status: 'unpaid', counterparty: 'Gati Express' },
      { invoice_number: 'INV-AL-003', date: '2026-06-01', amount: 430000, status: 'unpaid', counterparty: 'SafeExpress' },
      { invoice_number: 'INV-AL-004', date: '2026-06-12', amount: 310000, status: 'unpaid', counterparty: 'DHL India' }
    ];
    for (const i of apexInvoices) {
      await pgClient.query(`
        INSERT INTO public.invoices (company_id, invoice_number, date, amount, status, counterparty)
        VALUES ($1, $2, $3, $4, $5, $6)
      `, [apexCompId, i.invoice_number, i.date, i.amount, i.status, i.counterparty]);
    }

    const apexGst = [
      { period: '2025-12', taxable_value: 1550000, tax_amount: 77500 },
      { period: '2026-01', taxable_value: 1280000, tax_amount: 64000 },
      { period: '2026-02', taxable_value: 1100000, tax_amount: 55000 },
      { period: '2026-03', taxable_value: 950000, tax_amount: 47500 },
      { period: '2026-04', taxable_value: 710000, tax_amount: 35500 },
      { period: '2026-05', taxable_value: 580000, tax_amount: 29000 }
    ];
    for (const g of apexGst) {
      await pgClient.query(`
        INSERT INTO public.gst_records (company_id, period, taxable_value, tax_amount)
        VALUES ($1, $2, $3, $4)
      `, [apexCompId, g.period, g.taxable_value, g.tax_amount]);
    }

    const apexDocs = [
      { name: 'PAN_Card_ApexLogistics.pdf', type: 'pan', size: '510 KB', url: '#' },
      { name: 'Aadhaar_Amit_Patel.pdf', type: 'aadhaar', size: '690 KB', url: '#' },
      { name: 'GSTR_3B_ApexLogistics_May.pdf', type: 'gst_return', size: '1.3 MB', url: '#' },
      { name: 'ApexLogistics_BankStatement_Q1.pdf', type: 'bank_statement', size: '4.2 MB', url: '#' }
    ];
    for (const d of apexDocs) {
      await pgClient.query(`
        INSERT INTO public.uploaded_documents (company_id, name, type, size, url)
        VALUES ($1, $2, $3, $4, $5)
      `, [apexCompId, d.name, d.type, d.size, d.url]);
    }

    const apexRepRes = await pgClient.query(`
      INSERT INTO public.financial_reports (
        company_id, liquidity_score, stability_score, compliance_score, 
        cashflow_score, growth_score, credit_behaviour_score, final_score, 
        risk_level, z_score, z_score_classification, profitability_ratio, debt_ratio
      ) VALUES ($1, 32, 40, 55, 38, 42, 45, 42, 'high', 1.15, 'distress', 2.1, 3.20)
      RETURNING id
    `, [apexCompId]);
    const apexRepId = apexRepRes.rows[0].id;

    await pgClient.query(`
      INSERT INTO public.ai_credit_reports (company_id, report_id, strengths, weaknesses, recommendations, fraud_risk)
      VALUES (
        $1, $2, 
        ARRAY['High demand sector: logistics and supply-chain operations show resilient macro demand.'],
        ARRAY['Highly Leveraged: Debt-to-Equity is critical at 3.20x.', 'Liquidity Crunch: Current account balance is inadequate to cover immediate debt obligations.', 'Negative cash flow signals: ledger contains repeated bounced transaction fees.'],
        ARRAY['Restructure short-term vehicle loans into longer tenure facilities to free up cash.', 'Inject equity immediately to address working capital deficit.'],
        'High Risk'
      )
    `, [apexCompId, apexRepId]);

    await pgClient.query(`
      INSERT INTO public.applications (company_id, amount, tenure, status, officer_id)
      VALUES ($1, 8000000, 60, 'under_review', $2)
    `, [apexCompId, officerId]);

    // Insert Audit logs for setup
    console.log('Recording audit logs...');
    await pgClient.query(`
      INSERT INTO public.audit_logs (user_id, email, role, action, browser, device, ip_address)
      VALUES 
        ('11111111-1111-1111-1111-111111111111', 'vanguard.demo@idbi.com', 'msme', 'Onboarding completed and Vanguard Tech datasets initialized.', 'Chrome 126.0.0', 'Windows Desktop', '192.168.1.1'),
        ('22222222-2222-2222-2222-222222222222', 'karan.demo@idbi.com', 'msme', 'Onboarding completed and Karan Textiles datasets initialized.', 'Safari 17.2', 'macOS Laptop', '192.168.1.5'),
        ('33333333-3333-3333-3333-333333333333', 'apex.demo@idbi.com', 'msme', 'Onboarding completed and Apex Logistics datasets initialized.', 'Firefox 125.0', 'Linux Desktop', '192.168.1.10')
    `);

    // Insert Notifications
    console.log('Recording notifications...');
    await pgClient.query(`
      INSERT INTO public.notifications (user_id, title, message, is_read)
      VALUES 
        ('11111111-1111-1111-1111-111111111111', 'Baseline Analysis Available', 'Vanguard Tech Solutions analytical reports are calculated and ready.', false),
        ('22222222-2222-2222-2222-222222222222', 'Baseline Analysis Available', 'Karan Textiles analytical reports are calculated and ready.', false),
        ('33333333-3333-3333-3333-333333333333', 'Baseline Analysis Available', 'Apex Logistics analytical reports are calculated and ready.', false)
    `);

    console.log('✅ All realistic banking demo data seeded successfully!');
  } catch (err) {
    console.error('Error seeding demo data:', err);
  } finally {
    await pgClient.end();
  }
}

seed();
