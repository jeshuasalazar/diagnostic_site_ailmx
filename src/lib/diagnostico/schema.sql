-- schema.sql
-- Tablas del Módulo de Diagnóstico

-- Tabla Principal: Sesiones de Diagnóstico
CREATE TABLE IF NOT EXISTS diagnosis_sessions (
    id TEXT PRIMARY KEY,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    session_token TEXT NOT NULL,
    current_phase TEXT DEFAULT 'phase1_draft' NOT NULL,
    lead_email TEXT,
    lead_name TEXT,
    lead_phone TEXT,
    company_name TEXT,
    industry TEXT,
    qualification_score NUMERIC(5,2) DEFAULT 0.00,
    is_qualified BOOLEAN GENERATED ALWAYS AS (qualification_score >= 60.00) STORED,
    consultant_id TEXT,
    calendar_booked BOOLEAN DEFAULT FALSE,
    meeting_date TIMESTAMP
);

-- Tabla de Respuestas Dinámicas (Fase 1)
CREATE TABLE IF NOT EXISTS diagnosis_answers (
    id TEXT PRIMARY KEY,
    session_id TEXT REFERENCES diagnosis_sessions(id) ON DELETE CASCADE NOT NULL,
    step_key TEXT NOT NULL,
    question_text TEXT NOT NULL,
    selected_option TEXT NOT NULL,
    metadata TEXT DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (session_id, step_key)
);

-- Tabla de Inteligencia de Mercado (Resultados del Research Agent)
CREATE TABLE IF NOT EXISTS diagnosis_market_intelligence (
    id TEXT PRIMARY KEY,
    session_id TEXT REFERENCES diagnosis_sessions(id) ON DELETE CASCADE NOT NULL,
    sources TEXT DEFAULT '[]' NOT NULL,
    industry_bottlenecks TEXT DEFAULT '[]' NOT NULL,
    competitors_identified TEXT DEFAULT '[]',
    market_average_salaries TEXT DEFAULT '{}',
    raw_agent_log TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (session_id)
);

-- Tabla de Métricas Financieras Internas (Fase 2)
CREATE TABLE IF NOT EXISTS diagnosis_financial_metrics (
    id TEXT PRIMARY KEY,
    session_id TEXT REFERENCES diagnosis_sessions(id) ON DELETE CASCADE NOT NULL,
    monthly_operational_hours INTEGER NOT NULL,
    manual_process_percentage NUMERIC(5,2) NOT NULL,
    average_hourly_salary NUMERIC(10,2) NOT NULL,
    annual_software_spend NUMERIC(12,2) NOT NULL,
    lead_volume_monthly INTEGER DEFAULT 0,
    conversion_rate NUMERIC(5,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (session_id)
);

-- Tabla de Proyecciones de ROI Calculadas
CREATE TABLE IF NOT EXISTS diagnosis_roi_projections (
    id TEXT PRIMARY KEY,
    session_id TEXT REFERENCES diagnosis_sessions(id) ON DELETE CASCADE NOT NULL,
    implementation_cost NUMERIC(12,2) NOT NULL,
    yearly_savings_conservative NUMERIC(12,2) NOT NULL,
    yearly_savings_expected NUMERIC(12,2) NOT NULL,
    yearly_savings_optimistic NUMERIC(12,2) NOT NULL,
    payback_months NUMERIC(5,2) NOT NULL,
    five_year_net_benefit NUMERIC(12,2) NOT NULL,
    calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (session_id)
);

-- Índices de Rendimiento
CREATE INDEX IF NOT EXISTS idx_sessions_qualification ON diagnosis_sessions(qualification_score);
CREATE INDEX IF NOT EXISTS idx_sessions_lead_email ON diagnosis_sessions(lead_email);
CREATE INDEX IF NOT EXISTS idx_answers_session_id ON diagnosis_answers(session_id);
