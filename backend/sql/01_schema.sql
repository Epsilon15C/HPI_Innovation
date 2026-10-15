-- ====================================================================
-- ESQUEMA DE BASE DE DATOS POSTGRESQL — PROYECTO HPI MANUFACTURING (MVP)
-- Fecha: 14 de octubre de 2026
-- Diseñado según: D-HPI-023 a D-HPI-029 y Diseño Técnico v0.9
-- ====================================================================

-- Habilitar extensión para generación de identificadores UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- --------------------------------------------------------------------
-- 1. SECUENCIA ATÓMICA GLOBAL PARA EL NÚMERO EV (Decisión D-HPI-020)
-- Correlativo global creciente, atómico y no reutilizable (sin MAX()+1)
-- Formato resultante: EV-0001, EV-0002, etc.
-- --------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS evaluation_ev_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    NO CYCLE;

-- Función helper para generar el siguiente identificador EV con formato
CREATE OR REPLACE FUNCTION next_ev_number() RETURNS VARCHAR(20) AS $$
DECLARE
    seq_val BIGINT;
BEGIN
    seq_val := nextval('evaluation_ev_seq');
    RETURN 'EV-' || LPAD(seq_val::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql;

-- --------------------------------------------------------------------
-- 2. TABLA PRINCIPAL DE EVALUACIONES TÉCNICAS
-- Identidad funcional: (ot_number, cil_normalized) UNIQUE
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS evaluations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ev_number VARCHAR(30) NOT NULL UNIQUE,
    ot_number VARCHAR(100) NOT NULL,
    cil_raw VARCHAR(100) NOT NULL,
    cil_normalized VARCHAR(100) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Borrador' 
        CHECK (status IN ('Borrador', 'En revisión', 'Aprobada', 'Emitida')),
    current_revision INT NOT NULL DEFAULT 1 CHECK (current_revision >= 1),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_evaluations_status ON evaluations(status);
CREATE INDEX IF NOT EXISTS idx_evaluations_ot ON evaluations(ot_number);
CREATE INDEX IF NOT EXISTS idx_evaluations_cil_norm ON evaluations(cil_normalized);

-- --------------------------------------------------------------------
-- 3. TABLA DE BORRADORES (D-HPI-023: guardable con campos incompletos)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS evaluation_drafts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    evaluation_id UUID NOT NULL REFERENCES evaluations(id) ON DELETE CASCADE,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_draft_evaluation UNIQUE (evaluation_id)
);

-- --------------------------------------------------------------------
-- 4. REVISIONES DE EVALUACIÓN (Trazabilidad y control de versiones)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS evaluation_revisions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    evaluation_id UUID NOT NULL REFERENCES evaluations(id) ON DELETE CASCADE,
    revision_no INT NOT NULL,
    status VARCHAR(30) NOT NULL,
    snapshot JSONB NOT NULL,
    reopen_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_eval_revision UNIQUE (evaluation_id, revision_no)
);

-- --------------------------------------------------------------------
-- 5. PAREJA DOCUMENTAL (DOCX y PDF de trabajo) (D-HPI-024 / D-HPI-025)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS document_packages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    evaluation_id UUID NOT NULL REFERENCES evaluations(id) ON DELETE CASCADE,
    revision_no INT NOT NULL,
    docx_filename VARCHAR(255) NOT NULL,
    docx_hash VARCHAR(64) NOT NULL, -- SHA-256
    pdf_filename VARCHAR(255) NOT NULL,
    pdf_hash VARCHAR(64) NOT NULL,  -- SHA-256
    docx_storage_key TEXT,
    pdf_storage_key TEXT,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- --------------------------------------------------------------------
-- 6. EMISIONES OFICIALES INMUTABLES (D-HPI-025 / D-HPI-026)
-- Emisiones históricas nunca se sobrescriben al reabrir una evaluación
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS evaluation_issues (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    evaluation_id UUID NOT NULL REFERENCES evaluations(id) ON DELETE RESTRICT,
    revision_no INT NOT NULL,
    ev_number VARCHAR(30) NOT NULL,
    docx_filename VARCHAR(255) NOT NULL,
    docx_hash VARCHAR(64) NOT NULL,
    pdf_filename VARCHAR(255) NOT NULL,
    pdf_hash VARCHAR(64) NOT NULL,
    snapshot JSONB NOT NULL,
    issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_evaluation_issue UNIQUE (evaluation_id, revision_no)
);

-- --------------------------------------------------------------------
-- 7. EVENTOS DE AUDITORÍA TÉCNICA (Sin atribución personal por D-HPI-027)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    evaluation_id UUID REFERENCES evaluations(id) ON DELETE SET NULL,
    event_type VARCHAR(50) NOT NULL, -- DRAFT_SAVED, SUBMITTED_TO_REVIEW, APPROVED, ISSUED, REOPENED
    reason TEXT,
    details JSONB DEFAULT '{}'::jsonb,
    ip_address VARCHAR(45),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_eval_id ON audit_events(evaluation_id);
CREATE INDEX IF NOT EXISTS idx_audit_created_at ON audit_events(created_at);
