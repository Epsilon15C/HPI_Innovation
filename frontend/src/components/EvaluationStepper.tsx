import React from 'react';
import { Check, AlertTriangle, Lock, ChevronRight } from 'lucide-react';
import { Evaluation, EvaluationStepId, EvaluationStepInfo } from '../types/hpi';
import { getDetailedMissingRequirements } from '../utils/hpiRules';

interface EvaluationStepperProps {
  current: Evaluation;
  activeStep: EvaluationStepId;
  onStepClick: (step: EvaluationStepInfo) => void;
}

export const EvaluationStepper: React.FC<EvaluationStepperProps> = ({
  current,
  activeStep,
  onStepClick,
}) => {
  const missingReqs = getDetailedMissingRequirements(current);

  const missingGenerales = missingReqs.filter((m) => m.tab === 'generales').length;
  const missingComponentes = missingReqs.filter((m) => m.tab === 'componentes').length;
  const missingRepuestos = missingReqs.filter((m) => m.tab === 'repuestos').length;

  const hasFinalDocs = !!(current.docx && current.pdf);
  const hasBaseDoc = !!current.docxBaseGenerado;

  const isEmitted = current.estado === 'Emitida';
  const isApproved = current.estado === 'Aprobada';
  const isReview = current.estado === 'En revisión';
  const canApprove = missingReqs.length === 0 && hasFinalDocs;

  const steps: EvaluationStepInfo[] = [
    {
      id: 'datos',
      stepTag: 'PASO 1',
      title: 'Información General',
      label: 'PASO 1 · Información General',
      shortLabel: 'PASO 1',
      description:
        missingGenerales === 0
          ? 'Identificación completa'
          : `${missingGenerales} campos pendientes`,
      status: missingGenerales === 0 ? 'completed' : activeStep === 'datos' ? 'current' : 'warning',
      page: 'formulario',
      tab: 'generales',
      missingCount: missingGenerales,
    },
    {
      id: 'componentes',
      stepTag: 'PASO 2',
      title: 'Evaluación de Componentes',
      label: 'PASO 2 · Evaluación de Componentes',
      shortLabel: 'PASO 2',
      description:
        missingComponentes === 0 && (current.componentesEvaluados?.length || 0) > 0
          ? `${current.componentesEvaluados.length} componentes evaluados`
          : `${missingComponentes} pendientes`,
      status:
        missingComponentes === 0 && (current.componentesEvaluados?.length || 0) > 0
          ? 'completed'
          : activeStep === 'componentes'
            ? 'current'
            : 'warning',
      page: 'formulario',
      tab: 'componentes',
      missingCount: missingComponentes,
    },
    {
      id: 'repuestos',
      stepTag: 'PASO 3',
      title: 'Reparación y Repuestos',
      label: 'PASO 3 · Reparación y Repuestos',
      shortLabel: 'PASO 3',
      description:
        missingRepuestos === 0 ? 'Repuestos y trabajos listos' : `${missingRepuestos} pendientes`,
      status:
        missingRepuestos === 0 ? 'completed' : activeStep === 'repuestos' ? 'current' : 'warning',
      page: 'formulario',
      tab: 'repuestos',
      missingCount: missingRepuestos,
    },
    {
      id: 'documentos',
      stepTag: 'PASO 4',
      title: 'Maquetación Documental',
      label: 'PASO 4 · Maquetación Documental',
      shortLabel: 'PASO 4',
      description: hasFinalDocs
        ? 'DOCX y PDF cargados'
        : hasBaseDoc
          ? 'Word base generado (falta subir versión final)'
          : 'Pendiente generar Word',
      status: hasFinalDocs
        ? 'completed'
        : activeStep === 'documentos'
          ? 'current'
          : hasBaseDoc
            ? 'warning'
            : 'pending',
      page: 'documentos',
    },
    {
      id: 'emision',
      stepTag: 'PASO 5',
      title: 'Aprobación y Emisión',
      label: 'PASO 5 · Aprobación y Emisión',
      shortLabel: 'PASO 5',
      description: isEmitted
        ? `Emitido R${String(current.revision).padStart(2, '0')}`
        : isApproved
          ? 'Aprobación técnica vigente'
          : isReview
            ? 'En revisión de calidad'
            : !canApprove
              ? 'Bloqueado (requiere datos y docs)'
              : 'Listo para revisión',
      status:
        isEmitted || isApproved
          ? 'completed'
          : isReview || activeStep === 'emision'
            ? 'current'
            : !canApprove
              ? 'locked'
              : 'pending',
      page: 'revision',
    },
  ];

  const getStepIcon = (step: EvaluationStepInfo, index: number) => {
    switch (step.status) {
      case 'completed':
        return <Check size={16} strokeWidth={2.8} />;
      case 'warning':
        return <AlertTriangle size={15} />;
      case 'locked':
        return <Lock size={14} />;
      case 'current':
        return <span>{index + 1}</span>;
      default:
        return <span>{index + 1}</span>;
    }
  };

  return (
    <div className="stepper-container">
      <div className="stepper-track">
        {steps.map((step, idx) => {
          const isCurrent = activeStep === step.id;

          return (
            <React.Fragment key={step.id}>
              <div
                className={`stepper-step step-${step.status} ${isCurrent ? 'step-active' : ''}`}
                onClick={() => onStepClick(step)}
                title={`${step.label}: ${step.description}`}
                role="button"
                tabIndex={0}
              >
                <div className="stepper-circle">{getStepIcon(step, idx)}</div>
                <div className="stepper-content">
                  <span className="stepper-step-tag">{step.stepTag}</span>
                  <span className="stepper-title">{step.title}</span>
                  <span className="stepper-desc">{step.description}</span>
                </div>
              </div>

              {idx < steps.length - 1 && (
                <div
                  className={`stepper-connector ${step.status === 'completed' ? 'connector-completed' : ''}`}
                >
                  <ChevronRight size={14} className="stepper-connector-arrow" />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
