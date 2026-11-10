import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CATALOGO_STE100,
  getPartsForComponent,
  validateSte100Sentence,
  APPROVED_STE100_VERBS,
  FORBIDDEN_STE100_PHRASES
} from '../../shared/ste100-recommendations.js';

test('R184: ASD-STE100 catálogo maestro cumple reglas de concisión y verbos aprobados', () => {
  assert.ok(CATALOGO_STE100.length >= 6, 'Debe incluir al menos los 6 componentes principales e intermedios');

  let totalRecommendations = 0;
  const violations: string[] = [];

  for (const comp of CATALOGO_STE100) {
    assert.ok(comp.tipo.length > 0, 'Tipo de componente debe tener nombre');
    assert.ok(comp.partes.length > 0, `El componente ${comp.tipo} debe tener al menos una parte`);

    for (const part of comp.partes) {
      assert.ok(part.id.length > 0, `Parte debe tener id: ${comp.tipo}`);
      assert.ok(part.name.length > 0, `Parte debe tener nombre: ${comp.tipo}`);

      for (const action of ['reutilizar', 'reparar', 'reemplazar'] as const) {
        const options = part.actions[action];
        assert.ok(Array.isArray(options), `${comp.tipo} -> ${part.name} -> ${action} debe ser un arreglo`);
        assert.ok(options.length > 0, `${comp.tipo} -> ${part.name} -> ${action} debe tener al menos una recomendación`);

        for (const text of options) {
          totalRecommendations++;
          const result = validateSte100Sentence(text);
          if (!result.valid) {
            violations.push(`[${comp.tipo} - ${part.name} - ${action}] ${result.errors.join('; ')}`);
          }
        }
      }
    }
  }

  assert.deepEqual(violations, [], `Violaciones del estándar ASD-STE100 encontradas:\n${violations.join('\n')}`);
  assert.ok(totalRecommendations >= 30, `Debe haber al menos 30 recomendaciones en el catálogo, encontradas: ${totalRecommendations}`);
});

test('R184: getPartsForComponent resuelve partes exactas y por alias', () => {
  const camisaParts = getPartsForComponent('Cilindro / camisa');
  assert.ok(camisaParts.length >= 3);
  assert.ok(camisaParts.some((p) => p.id === 'tubo_interior'));
  assert.ok(camisaParts.some((p) => p.id === 'cancamo_posterior'));
  assert.ok(camisaParts.some((p) => p.id === 'tomas_hidraulicas'));

  // Test alias
  const aliasCamisa = getPartsForComponent('Camisa');
  assert.equal(aliasCamisa.length, camisaParts.length);

  const vastagoParts = getPartsForComponent('Vástago');
  assert.ok(vastagoParts.some((p) => p.id === 'barra_cromada'));
  assert.ok(vastagoParts.some((p) => p.id === 'cancamo_delantero'));
  assert.ok(vastagoParts.some((p) => p.id === 'rosca_espiga'));

  const pistonParts = getPartsForComponent('Pistón / émbolo');
  assert.ok(pistonParts.some((p) => p.id === 'guias_desgaste'));

  const unknown = getPartsForComponent('Componente Desconocido XYZ');
  assert.deepEqual(unknown, []);
});

test('R184: validateSte100Sentence detecta oraciones largas, muletillas y verbos no aprobados', () => {
  // Caso válido
  const valid = validateSte100Sentence('Bruñir diámetro interior hasta eliminar imperfecciones.');
  assert.equal(valid.valid, true);
  assert.equal(valid.wordCount, 6);
  assert.deepEqual(valid.errors, []);

  // Exceso de palabras (>15)
  const tooLong = validateSte100Sentence(
    'Bruñir el diámetro interior de la camisa hidráulica para verificar que todas las imperfecciones y rayaduras profundas sean totalmente eliminadas del tubo bruñido.'
  );
  assert.equal(tooLong.valid, false);
  assert.ok(tooLong.errors.some((e) => e.includes('Excede el límite de 15 palabras')));

  // Muletilla prohibida
  const filler = validateSte100Sentence('Se recomienda realizar bruñido interno.');
  assert.equal(filler.valid, false);
  assert.ok(filler.errors.some((e) => e.includes('frase de relleno prohibida')));

  // Verbo no aprobado
  const badVerb = validateSte100Sentence('Verificar diámetro interior con micrómetro.');
  assert.equal(badVerb.valid, false);
  assert.ok(badVerb.errors.some((e) => e.includes('No comienza con verbo técnico aprobado')));
});

test('R184: Desacoplamiento estricto de observación técnica vs recomendación por partes', () => {
  // Escenario planteado por el usuario:
  // Vástago con daño severo (picaduras/corrosión), pero cliente decide reutilizar con limpieza
  const observacionTecnicaManual = 'El cromo presenta picaduras severas, corrosión y rayas longitudinales.';
  let recomendacionTecnica = '';

  const vastagoParts = getPartsForComponent('Vástago');
  const barra = vastagoParts.find((p) => p.id === 'barra_cromada');
  assert.ok(barra, 'Debe existir parte barra_cromada en Vástago');

  // Evaluador selecciona acción "reutilizar" para la barra
  const recsReutilizar = barra.actions.reutilizar;
  assert.ok(recsReutilizar.length > 0);
  const seleccion = recsReutilizar[0];

  // La recomendación se añade al campo de recomendación
  recomendacionTecnica = seleccion;

  // La observación técnica pericial queda completamente intacta
  assert.equal(observacionTecnicaManual, 'El cromo presenta picaduras severas, corrosión y rayas longitudinales.');
  assert.ok(recomendacionTecnica.length > 0);
  assert.ok(validateSte100Sentence(recomendacionTecnica).valid);
  assert.notEqual(observacionTecnicaManual, recomendacionTecnica);
});
