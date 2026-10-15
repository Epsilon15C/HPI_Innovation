-- ====================================================================
-- MIGRACIÓN 02: REMOVER RESTRICCIÓN DE UNICIDAD (OT + CIL)
-- Fecha: 15 de octubre de 2026
-- Razón: Adopción del Identificador Único Universal (EV-XXXX).
--        Múltiples evaluaciones pueden compartir legítimamente la misma OT
--        (ej. múltiples cilindros en una orden o corrección libre de OT).
-- ====================================================================

-- 1. Eliminar la restricción UNIQUE sobre (ot_number, cil_normalized)
ALTER TABLE evaluations DROP CONSTRAINT IF EXISTS uq_evaluation_ot_cil;

-- 2. Permitir que cil_raw y cil_normalized sean nulos/opcionales
ALTER TABLE evaluations ALTER COLUMN cil_raw DROP NOT NULL;
ALTER TABLE evaluations ALTER COLUMN cil_normalized DROP NOT NULL;

-- 3. Asegurar índice rápido de búsqueda por OT (para consultas en taller)
CREATE INDEX IF NOT EXISTS idx_evaluations_ot_search ON evaluations(ot_number);
