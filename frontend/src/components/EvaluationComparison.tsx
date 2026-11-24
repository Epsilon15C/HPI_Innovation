import './evaluation-comparison.css';
export function EvaluationComparison({
  observation,
  recommendation,
}: {
  observation: string;
  recommendation: string;
}) {
  return (
    <details className="evaluation-comparison">
      <summary>Comparar con evaluación</summary>
      <div>
        <section>
          <strong>Observación actual</strong>
          <p>{observation.trim() || 'Sin observación'}</p>
        </section>
        <section>
          <strong>Recomendación actual</strong>
          <p>{recommendation.trim() || 'Sin recomendación'}</p>
        </section>
      </div>
    </details>
  );
}
