import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMISA_CHECKLIST_CONFIG,
  FABRICAR_CAMISA_OPTIONS,
  VASTAGO_CHECKLIST_CONFIG,
  FABRICAR_VASTAGO_OPTIONS,
  TAPA_CHECKLIST_CONFIG,
  FABRICAR_TAPA_OPTIONS,
  TAPA_POSTERIOR_CHECKLIST_CONFIG,
  FABRICAR_TAPA_POSTERIOR_OPTIONS,
  PISTON_CHECKLIST_CONFIG,
  FABRICAR_PISTON_OPTIONS,
  BRIDA_CHECKLIST_CONFIG,
  FABRICAR_BRIDA_OPTIONS,
  SOBRE_TAPA_CHECKLIST_CONFIG,
  FABRICAR_SOBRE_TAPA_OPTIONS,
  CUERPO_INTERMEDIO_CHECKLIST_CONFIG,
  FABRICAR_CUERPO_INTERMEDIO_OPTIONS,
  getWorkshopConfigForComponent,
  generateWorkshopTexts,
  mergeWorkshopText,
  type WorkshopEvaluationState,
} from '../../shared/workshop-checklist.js';

test('R-WS-01: Configuración de evaluación para Cilindro / Camisa contiene las 13 partes requeridas', () => {
  assert.equal(CAMISA_CHECKLIST_CONFIG.length, 13);

  const ids = CAMISA_CHECKLIST_CONFIG.map((c) => c.id);
  assert.ok(ids.includes('sup_brunida'));
  assert.ok(ids.includes('superficie_exterior'));
  assert.ok(ids.includes('diametro_sellado'));
  assert.ok(ids.includes('diametro_roscado'));
  assert.ok(ids.includes('brida'));
  assert.ok(ids.includes('agujero_roscado_brida'));
  assert.ok(ids.includes('diametro_ojo_horquilla'));
  assert.ok(ids.includes('caras_ext_cancamo'));
  assert.ok(ids.includes('caras_int_horquilla'));
  assert.ok(ids.includes('caneria_externa'));
  assert.ok(ids.includes('caneria_interna'));
  assert.ok(ids.includes('toma_extension'));
  assert.ok(ids.includes('toma_retraccion'));
});

test('R-WS-02: Genera observaciones y recomendaciones técnicas para daños específicos', () => {
  const state: WorkshopEvaluationState = {
    items: {
      sup_brunida: {
        resultado: 'profundas',
        recomendacion: 'oversize',
      },
      diametro_sellado: {
        resultado: 'fuera_tolerancia',
        recomendacion: 'relleno_maquinado',
      },
    },
  };

  const { comentarios, recomendaciones } = generateWorkshopTexts(state);

  assert.equal(comentarios.length, 2);
  assert.ok(comentarios[0].includes('rayaduras profundas'));
  assert.ok(comentarios[1].includes('fuera de tolerancia'));

  assert.equal(recomendaciones.length, 2);
  assert.ok(recomendaciones[0].includes('bruñido oversize'));
  assert.ok(recomendaciones[1].includes('Rellenar y maquinar diámetro de sellado'));
});

test('R-WS-03: Inserto en agujeros de brida incluye cantidad cuando está especificada', () => {
  const state: WorkshopEvaluationState = {
    items: {
      agujero_roscado_brida: {
        resultado: 'hilos_desgastados',
        recomendacion: 'inserto',
        cantidad: 4,
      },
    },
  };

  const { comentarios, recomendaciones } = generateWorkshopTexts(state);
  assert.equal(comentarios.length, 1);
  assert.ok(comentarios[0].includes('hilos desgastados'));

  assert.equal(recomendaciones.length, 1);
  assert.ok(recomendaciones[0].includes('(4 unidades)'));
});

test('R-WS-04: Fabricar camisa genera dictamen técnico y recomendación crítica', () => {
  const state: WorkshopEvaluationState = {
    items: {},
    fabricarCamisa: 'tubo_microbrunido',
  };

  const { comentarios, recomendaciones } = generateWorkshopTexts(state);
  assert.equal(comentarios.length, 1);
  assert.ok(comentarios[0].includes('desgaste/daño crítico no recuperable por bruñido'));

  assert.equal(recomendaciones.length, 1);
  assert.ok(recomendaciones[0].includes('tubo micro bruñido'));
});

test('R-WS-05: mergeWorkshopText añade oraciones nuevas sin duplicar', () => {
  const initial = 'Superficie bruñida presenta rayaduras profundas.';
  const newSentences = [
    'Superficie bruñida presenta rayaduras profundas.', // Duplicado no debería añadirse
    'Diámetro de sellado fuera de tolerancia.',
  ];

  const merged = mergeWorkshopText(initial, newSentences);
  assert.equal(
    merged,
    'Superficie bruñida presenta rayaduras profundas.\nDiámetro de sellado fuera de tolerancia.'
  );

  // Si el texto inicial está vacío:
  const emptyMerged = mergeWorkshopText('', newSentences);
  assert.equal(
    emptyMerged,
    'Superficie bruñida presenta rayaduras profundas.\nDiámetro de sellado fuera de tolerancia.'
  );
});

test('R-WS-06: Todas las partes de la ficha inician en estado neutro "—" y tienen "OK" disponible', () => {
  for (const row of CAMISA_CHECKLIST_CONFIG) {
    const emptyOpt = row.resultadoOptions.find((o) => o.value === '');
    assert.ok(emptyOpt, `La fila ${row.label} debe tener opción vacía`);
    assert.equal(emptyOpt.label, '—', `La fila ${row.label} debe mostrar "—" por defecto`);

    const okOpt = row.resultadoOptions.find((o) => o.value === 'ok');
    assert.ok(okOpt, `La fila ${row.label} debe tener la opción "OK" disponible`);
    assert.equal(okOpt.label, 'OK');
  }
});

test('R-WS-07: Selector de fabricar camisa nueva inicia en estado neutro "—"', () => {
  const emptyFabricar = FABRICAR_CAMISA_OPTIONS.find((f) => f.value === '');
  assert.ok(emptyFabricar);
  assert.equal(emptyFabricar.label, '—');
});

test('R-WS-08: Configuración de evaluación para Vástago contiene las 13 partes requeridas del taller', () => {
  assert.equal(VASTAGO_CHECKLIST_CONFIG.length, 13);

  const ids = VASTAGO_CHECKLIST_CONFIG.map((c) => c.id);
  assert.ok(ids.includes('sup_cromada'));
  assert.ok(ids.includes('sup_interior'));
  assert.ok(ids.includes('diametro_sellado_b2'));
  assert.ok(ids.includes('diametro_roscado_espiga'));
  assert.ok(ids.includes('diametro_roscado_cancamo'));
  assert.ok(ids.includes('agujero_roscado_cancamo'));
  assert.ok(ids.includes('diametro_ojo_horquilla'));
  assert.ok(ids.includes('caras_ext_cancamo'));
  assert.ok(ids.includes('caras_int_horquilla'));
  assert.ok(ids.includes('caneria_externa'));
  assert.ok(ids.includes('caneria_interna'));
  assert.ok(ids.includes('toma_extension'));
  assert.ok(ids.includes('toma_retraccion'));
});

test('R-WS-09: Todas las partes de la ficha de Vástago inician en estado neutro "—" y tienen "OK" disponible', () => {
  for (const row of VASTAGO_CHECKLIST_CONFIG) {
    const emptyOpt = row.resultadoOptions.find((o) => o.value === '');
    assert.ok(emptyOpt, `La fila ${row.label} debe tener opción vacía`);
    assert.equal(emptyOpt.label, '—', `La fila ${row.label} debe mostrar "—" por defecto`);

    const okOpt = row.resultadoOptions.find((o) => o.value === 'ok');
    assert.ok(okOpt, `La fila ${row.label} debe tener la opción "OK" disponible`);
    assert.equal(okOpt.label, 'OK');

    const emptyRec = row.recomendacionOptions.find((o) => o.value === '');
    assert.ok(emptyRec, `La recomendación de la fila ${row.label} debe tener opción vacía`);
    assert.equal(emptyRec.label, '—');
  }
});

test('R-WS-10: Selector de fabricar vástago nuevo inicia en "—" y contiene las opciones de taller', () => {
  const emptyFabricar = FABRICAR_VASTAGO_OPTIONS.find((f) => f.value === '');
  assert.ok(emptyFabricar);
  assert.equal(emptyFabricar.label, '—');

  const values = FABRICAR_VASTAGO_OPTIONS.map((f) => f.value);
  assert.ok(values.includes('barra_cromada'));
  assert.ok(values.includes('barra_perforada'));
  assert.ok(values.includes('tubo_cromado'));
});

test('R-WS-11: getWorkshopConfigForComponent resuelve correctamente según el componente', () => {
  const camisaConf = getWorkshopConfigForComponent('Cilindro / Camisa');
  assert.ok(camisaConf);
  assert.equal(camisaConf.pieceKind, 'camisa');
  assert.equal(camisaConf.fabricarLabel, 'Fabricar camisa nueva:');

  const vastagoConf = getWorkshopConfigForComponent('Vástago');
  assert.ok(vastagoConf);
  assert.equal(vastagoConf.pieceKind, 'vastago');
  assert.equal(vastagoConf.fabricarLabel, 'Fabricar vástago nuevo:');

  const nullConf = getWorkshopConfigForComponent('Bocina');
  assert.equal(nullConf, null);
});

test('R-WS-12: Genera observaciones y recomendaciones técnicas para Vástago', () => {
  const state: WorkshopEvaluationState = {
    items: {
      sup_cromada: {
        resultado: 'profundas',
        recomendacion: 'cromado',
      },
      diametro_sellado_b2: {
        resultado: 'fuera_tolerancia',
        recomendacion: 'rectificar',
      },
      agujero_roscado_cancamo: {
        resultado: 'hilos_desgastados',
        recomendacion: 'inserto',
        cantidad: 2,
      },
    },
    fabricarVastago: 'barra_cromada',
  };

  const vastagoConfig = getWorkshopConfigForComponent('Vástago')!;
  const { comentarios, recomendaciones } = generateWorkshopTexts(
    state,
    vastagoConfig.config,
    vastagoConfig.fabricarOptions
  );

  assert.equal(comentarios.length, 4);
  assert.ok(comentarios[0].includes('desprendimiento') || comentarios[0].includes('pérdida de capa de cromo'));
  assert.ok(comentarios[1].includes('sellado B2'));
  assert.ok(comentarios[2].includes('hilos desgastados'));
  assert.ok(comentarios[3].includes('daño severo/pandeo/desgaste crítico no recuperable por cromado'));

  assert.equal(recomendaciones.length, 4);
  assert.ok(recomendaciones[0].includes('cromado duro'));
  assert.ok(recomendaciones[1].includes('Rectificar diámetro de sellado B2'));
  assert.ok(recomendaciones[2].includes('(2 unidades)'));
  assert.ok(recomendaciones[3].includes('Fabricar nuevo vástago en barra cromada'));
});

test('R-WS-13: Configuración de evaluación para Tapa principal contiene las 4 partes requeridas de taller', () => {
  assert.equal(TAPA_CHECKLIST_CONFIG.length, 4);

  const ids = TAPA_CHECKLIST_CONFIG.map((c) => c.id);
  assert.ok(ids.includes('diametro_roscado'));
  assert.ok(ids.includes('pestana_apoyo_sello'));
  assert.ok(ids.includes('alojamiento_sellos'));
  assert.ok(ids.includes('diametro_sellado'));
});

test('R-WS-14: Todas las partes de la ficha de Tapa principal inician en "—" y tienen "OK" disponible', () => {
  for (const row of TAPA_CHECKLIST_CONFIG) {
    const emptyOpt = row.resultadoOptions.find((o) => o.value === '');
    assert.ok(emptyOpt, `La fila ${row.label} debe tener opción vacía`);
    assert.equal(emptyOpt.label, '—', `La fila ${row.label} debe mostrar "—" por defecto`);

    const okOpt = row.resultadoOptions.find((o) => o.value === 'ok');
    assert.ok(okOpt, `La fila ${row.label} debe tener la opción "OK" disponible`);
    assert.equal(okOpt.label, 'OK');

    const emptyRec = row.recomendacionOptions.find((o) => o.value === '');
    assert.ok(emptyRec, `La recomendación de la fila ${row.label} debe tener opción vacía`);
    assert.equal(emptyRec.label, '—');
  }
});

test('R-WS-15: Selector de fabricar tapa principal nueva inicia en "—" y contiene únicamente Fabricar según muestra', () => {
  const emptyFabricar = FABRICAR_TAPA_OPTIONS.find((f) => f.value === '');
  assert.ok(emptyFabricar);
  assert.equal(emptyFabricar.label, '—');

  const values = FABRICAR_TAPA_OPTIONS.map((f) => f.value);
  assert.ok(values.includes('segun_muestra'));
  assert.equal(values.includes('barra_perforada'), false);
  assert.equal(values.includes('acero_sae_1045'), false);
  assert.equal(FABRICAR_TAPA_OPTIONS.length, 2);
});

test('R-WS-16: getWorkshopConfigForComponent resuelve correctamente Tapa principal', () => {
  const tapaConf = getWorkshopConfigForComponent('Tapa principal');
  assert.ok(tapaConf);
  assert.equal(tapaConf.pieceKind, 'tapa');
  assert.equal(tapaConf.title, 'Ficha de evaluación de taller (Tapa principal)');
  assert.equal(tapaConf.fabricarLabel, 'Fabricar tapa principal nueva:');

  const tapaDelanteraConf = getWorkshopConfigForComponent('Tapa delantera');
  assert.ok(tapaDelanteraConf);
  assert.equal(tapaDelanteraConf.pieceKind, 'tapa');

  const tapaGenericaConf = getWorkshopConfigForComponent('Tapa');
  assert.ok(tapaGenericaConf);
  assert.equal(tapaGenericaConf.pieceKind, 'tapa');
});

test('R-WS-17: Genera observaciones y recomendaciones técnicas para Tapa principal', () => {
  const state: WorkshopEvaluationState = {
    items: {
      pestana_apoyo_sello: {
        resultado: 'desgaste_rayaduras',
        recomendacion: 'acondicionar_respaldo',
      },
      alojamiento_sellos: {
        resultado: 'fuera_tolerancia',
        recomendacion: 'modificar_alojamiento',
      },
      diametro_sellado: {
        resultado: 'deformacion',
        recomendacion: 'relleno_maquinado',
      },
    },
    fabricarTapa: 'segun_muestra',
  };

  const tapaConfig = getWorkshopConfigForComponent('Tapa principal')!;
  const { comentarios, recomendaciones } = generateWorkshopTexts(
    state,
    tapaConfig.config,
    tapaConfig.fabricarOptions
  );

  assert.equal(comentarios.length, 4);
  assert.ok(comentarios[0].includes('Pestaña de apoyo de sello principal presenta desgaste'));
  assert.ok(comentarios[1].includes('Alojamiento de sellos') && comentarios[1].includes('fuera de tolerancia'));
  assert.ok(comentarios[2].includes('Diámetro de sellado de tapa presenta deformación'));
  assert.ok(comentarios[3].includes('desgaste/daño crítico no recuperable'));

  assert.equal(recomendaciones.length, 4);
  assert.ok(recomendaciones[0].includes('Acondicionar pestaña de respaldo de sello principal'));
  assert.ok(recomendaciones[1].includes('Modificar y acondicionar alojamientos de sellos'));
  assert.ok(recomendaciones[2].includes('Rellenar y maquinar diámetro de sellado'));
  assert.ok(recomendaciones[3].includes('Fabricar nueva tapa principal según muestra y tolerancias dimensionales'));
});

test('R-WS-18: Pestaña de apoyo y Alojamiento de sellos no incluyen la opción Fabricar en recomendaciones', () => {
  const pestana = TAPA_CHECKLIST_CONFIG.find((c) => c.id === 'pestana_apoyo_sello');
  assert.ok(pestana);
  const pestanaFab = pestana.recomendacionOptions.find((r) => r.value === 'fabricar');
  assert.equal(pestanaFab, undefined, 'Pestaña de apoyo no debe tener opción Fabricar');

  const aloj = TAPA_CHECKLIST_CONFIG.find((c) => c.id === 'alojamiento_sellos');
  assert.ok(aloj);
  const alojFab = aloj.recomendacionOptions.find((r) => r.value === 'fabricar');
  assert.equal(alojFab, undefined, 'Alojamiento de sellos no debe tener opción Fabricar');
});

test('R-WS-19: Configuración de evaluación para Pistón contiene las 6 partes requeridas de taller', () => {
  assert.equal(PISTON_CHECKLIST_CONFIG.length, 6);

  const ids = PISTON_CHECKLIST_CONFIG.map((c) => c.id);
  assert.ok(ids.includes('pestana_apoyo_sello'));
  assert.ok(ids.includes('diametro_sellado'));
  assert.ok(ids.includes('diametro_roscado'));
  assert.ok(ids.includes('alojamiento_sellos'));
  assert.ok(ids.includes('ranuras_agujeros_llave'));
  assert.ok(ids.includes('valvulas'));
});

test('R-WS-20: Todas las partes de la ficha de Pistón inician en "—" y tienen "OK" disponible', () => {
  for (const row of PISTON_CHECKLIST_CONFIG) {
    const emptyOpt = row.resultadoOptions.find((o) => o.value === '');
    assert.ok(emptyOpt, `La fila ${row.label} debe tener opción vacía`);
    assert.equal(emptyOpt.label, '—', `La fila ${row.label} debe mostrar "—" por defecto`);

    const okOpt = row.resultadoOptions.find((o) => o.value === 'ok');
    assert.ok(okOpt, `La fila ${row.label} debe tener la opción "OK" disponible`);
    assert.equal(okOpt.label, 'OK');

    const emptyRec = row.recomendacionOptions.find((o) => o.value === '');
    assert.ok(emptyRec, `La recomendación de la fila ${row.label} debe tener opción vacía`);
    assert.equal(emptyRec.label, '—');
  }
});

test('R-WS-21: Selector de fabricar pistón nuevo inicia en "—" y contiene Fabricar según muestra', () => {
  const emptyFabricar = FABRICAR_PISTON_OPTIONS.find((f) => f.value === '');
  assert.ok(emptyFabricar);
  assert.equal(emptyFabricar.label, '—');

  const values = FABRICAR_PISTON_OPTIONS.map((f) => f.value);
  assert.ok(values.includes('segun_muestra'));
  assert.equal(FABRICAR_PISTON_OPTIONS.length, 2);
});

test('R-WS-22: getWorkshopConfigForComponent resuelve correctamente Pistón y variantes', () => {
  const pistonConf = getWorkshopConfigForComponent('Pistón');
  assert.ok(pistonConf);
  assert.equal(pistonConf.pieceKind, 'piston');
  assert.equal(pistonConf.title, 'Ficha de evaluación de taller (Pistón)');
  assert.equal(pistonConf.fabricarLabel, 'Fabricar pistón nuevo:');

  const emboloConf = getWorkshopConfigForComponent('Émbolo');
  assert.ok(emboloConf);
  assert.equal(emboloConf.pieceKind, 'piston');

  const pistonSinTildeConf = getWorkshopConfigForComponent('piston');
  assert.ok(pistonSinTildeConf);
  assert.equal(pistonSinTildeConf.pieceKind, 'piston');
});

test('R-WS-23: Genera observaciones y recomendaciones técnicas para Pistón', () => {
  const state: WorkshopEvaluationState = {
    items: {
      diametro_sellado: {
        resultado: 'desgaste_rayaduras',
        recomendacion: 'rectificado',
      },
      valvulas: {
        resultado: 'fuera_servicio',
        recomendacion: 'reemplazo',
      },
    },
    fabricarPiston: 'segun_muestra',
  };

  const pistonConfig = getWorkshopConfigForComponent('Pistón')!;
  const { comentarios, recomendaciones } = generateWorkshopTexts(
    state,
    pistonConfig.config,
    pistonConfig.fabricarOptions
  );

  assert.equal(comentarios.length, 3);
  assert.ok(comentarios[0].includes('Diámetro de sellado de pistón presenta desgaste y rayaduras'));
  assert.ok(comentarios[1].includes('Válvulas de pistón fuera de servicio'));
  assert.ok(comentarios[2].includes('Pistón presenta desgaste/daño crítico no recuperable'));

  assert.equal(recomendaciones.length, 3);
  assert.ok(recomendaciones[0].includes('Rectificar diámetro de sellado de pistón'));
  assert.ok(recomendaciones[1].includes('Reemplazar válvulas de pistón por nuevas'));
  assert.ok(recomendaciones[2].includes('Fabricar nuevo pistón según muestra y tolerancias dimensionales'));
});

test('R-WS-24: Configuración de evaluación para Tapa posterior contiene las 4 partes requeridas de taller', () => {
  assert.equal(TAPA_POSTERIOR_CHECKLIST_CONFIG.length, 4);

  const ids = TAPA_POSTERIOR_CHECKLIST_CONFIG.map((c) => c.id);
  assert.ok(ids.includes('diametro_roscado'));
  assert.ok(ids.includes('pestana_apoyo_sello'));
  assert.ok(ids.includes('alojamiento_sellos'));
  assert.ok(ids.includes('diametro_sellado'));
});

test('R-WS-25: Todas las partes de la ficha de Tapa posterior inician en "—" y tienen "OK" disponible', () => {
  for (const row of TAPA_POSTERIOR_CHECKLIST_CONFIG) {
    const emptyOpt = row.resultadoOptions.find((o) => o.value === '');
    assert.ok(emptyOpt, `La fila ${row.label} debe tener opción vacía`);
    assert.equal(emptyOpt.label, '—', `La fila ${row.label} debe mostrar "—" por defecto`);

    const okOpt = row.resultadoOptions.find((o) => o.value === 'ok');
    assert.ok(okOpt, `La fila ${row.label} debe tener la opción "OK" disponible`);
    assert.equal(okOpt.label, 'OK');

    const emptyRec = row.recomendacionOptions.find((o) => o.value === '');
    assert.ok(emptyRec, `La recomendación de la fila ${row.label} debe tener opción vacía`);
    assert.equal(emptyRec.label, '—');
  }
});

test('R-WS-26: Pestaña de apoyo y Alojamiento de sellos de Tapa posterior no incluyen Fabricar en recomendaciones', () => {
  const pestana = TAPA_POSTERIOR_CHECKLIST_CONFIG.find((c) => c.id === 'pestana_apoyo_sello');
  assert.ok(pestana);
  const pestanaFab = pestana.recomendacionOptions.find((r) => r.value === 'fabricar');
  assert.equal(pestanaFab, undefined);

  const aloj = TAPA_POSTERIOR_CHECKLIST_CONFIG.find((c) => c.id === 'alojamiento_sellos');
  assert.ok(aloj);
  const alojFab = aloj.recomendacionOptions.find((r) => r.value === 'fabricar');
  assert.equal(alojFab, undefined);
});

test('R-WS-27: Selector de fabricar tapa posterior nueva inicia en "—" y contiene Fabricar según muestra', () => {
  const emptyFabricar = FABRICAR_TAPA_POSTERIOR_OPTIONS.find((f) => f.value === '');
  assert.ok(emptyFabricar);
  assert.equal(emptyFabricar.label, '—');

  const values = FABRICAR_TAPA_POSTERIOR_OPTIONS.map((f) => f.value);
  assert.ok(values.includes('segun_muestra'));
  assert.equal(FABRICAR_TAPA_POSTERIOR_OPTIONS.length, 2);
});

test('R-WS-28: getWorkshopConfigForComponent resuelve correctamente Tapa posterior y variantes', () => {
  const tapaPostConf = getWorkshopConfigForComponent('Tapa posterior');
  assert.ok(tapaPostConf);
  assert.equal(tapaPostConf.pieceKind, 'tapa_posterior');
  assert.equal(tapaPostConf.title, 'Ficha de evaluación de taller (Tapa posterior)');
  assert.equal(tapaPostConf.fabricarLabel, 'Fabricar tapa posterior nueva:');

  const tapaTraseraConf = getWorkshopConfigForComponent('Tapa trasera');
  assert.ok(tapaTraseraConf);
  assert.equal(tapaTraseraConf.pieceKind, 'tapa_posterior');

  const tapaFondoConf = getWorkshopConfigForComponent('Tapa de fondo');
  assert.ok(tapaFondoConf);
  assert.equal(tapaFondoConf.pieceKind, 'tapa_posterior');

  const culataPostConf = getWorkshopConfigForComponent('Culata posterior');
  assert.ok(culataPostConf);
  assert.equal(culataPostConf.pieceKind, 'tapa_posterior');
});

test('R-WS-29: Genera observaciones y recomendaciones técnicas para Tapa posterior', () => {
  const state: WorkshopEvaluationState = {
    items: {
      diametro_roscado: {
        resultado: 'fuera_servicio',
        recomendacion: 'rectificar_roscado',
      },
      pestana_apoyo_sello: {
        resultado: 'desgaste_rayaduras',
        recomendacion: 'acondicionar_respaldo',
      },
    },
    fabricarTapaPosterior: 'segun_muestra',
  };

  const tapaPostConfig = getWorkshopConfigForComponent('Tapa posterior')!;
  const { comentarios, recomendaciones } = generateWorkshopTexts(
    state,
    tapaPostConfig.config,
    tapaPostConfig.fabricarOptions
  );

  assert.equal(comentarios.length, 3);
  assert.ok(comentarios[0].includes('Diámetro roscado de tapa posterior fuera de servicio'));
  assert.ok(comentarios[1].includes('Pestaña de apoyo de sello de tapa posterior presenta desgaste y rayaduras'));
  assert.ok(comentarios[2].includes('Tapa posterior presenta desgaste/daño crítico no recuperable'));

  assert.equal(recomendaciones.length, 3);
  assert.ok(recomendaciones[0].includes('Rectificar roscado de tapa posterior en torno'));
  assert.ok(recomendaciones[1].includes('Acondicionar pestaña de respaldo de sello de tapa posterior'));
  assert.ok(recomendaciones[2].includes('Fabricar nueva tapa posterior según muestra y tolerancias dimensionales'));
});

test('R-WS-30: Configuración de evaluación para Brida roscada contiene las 3 partes requeridas de taller', () => {
  assert.equal(BRIDA_CHECKLIST_CONFIG.length, 3);

  const ids = BRIDA_CHECKLIST_CONFIG.map((c) => c.id);
  assert.ok(ids.includes('diametro_exterior'));
  assert.ok(ids.includes('diametro_roscado'));
  assert.ok(ids.includes('ranuras_agujeros_llave'));

  const labels = BRIDA_CHECKLIST_CONFIG.map((c) => c.label);
  assert.ok(labels.includes('Ø Exterior'));
  assert.ok(labels.includes('Ø roscado'));
  assert.ok(labels.includes('Ranuras agujeros para llave'));
});

test('R-WS-31: Todas las partes de la ficha de Brida roscada inician en "—" y tienen "OK" disponible', () => {
  for (const row of BRIDA_CHECKLIST_CONFIG) {
    const emptyResult = row.resultadoOptions.find((r) => r.value === '');
    assert.ok(emptyResult, `La fila ${row.label} debe tener opción vacía`);
    assert.equal(emptyResult.label, '—');

    const okResult = row.resultadoOptions.find((r) => r.value === 'ok');
    assert.ok(okResult, `La fila ${row.label} debe tener opción OK`);
    assert.equal(okResult.label, 'OK');

    const emptyRec = row.recomendacionOptions.find((r) => r.value === '');
    assert.ok(emptyRec, `La recomendación de la fila ${row.label} debe tener opción vacía`);
    assert.equal(emptyRec.label, '—');
  }
});

test('R-WS-32: Opciones de recomendaciones de Brida roscada incluyen Limpieza, Rectificado/Rectificar roscado, y Rell. /Maqu.', () => {
  const ext = BRIDA_CHECKLIST_CONFIG.find((c) => c.id === 'diametro_exterior');
  assert.ok(ext);
  const extRecs = ext.recomendacionOptions.map((r) => r.value);
  assert.ok(extRecs.includes('limpieza'));
  assert.ok(extRecs.includes('rectificado'));
  assert.ok(extRecs.includes('relleno_maquinado'));

  const rosca = BRIDA_CHECKLIST_CONFIG.find((c) => c.id === 'diametro_roscado');
  assert.ok(rosca);
  const roscaRecs = rosca.recomendacionOptions.map((r) => r.value);
  assert.ok(roscaRecs.includes('limpieza'));
  assert.ok(roscaRecs.includes('rectificar_roscado'));
  assert.ok(roscaRecs.includes('relleno_maquinado'));

  const ranuras = BRIDA_CHECKLIST_CONFIG.find((c) => c.id === 'ranuras_agujeros_llave');
  assert.ok(ranuras);
  const ranurasRecs = ranuras.recomendacionOptions.map((r) => r.value);
  assert.ok(ranurasRecs.includes('limpieza'));
  assert.ok(ranurasRecs.includes('rectificado'));
  assert.ok(ranurasRecs.includes('relleno_maquinado'));
});

test('R-WS-33: Selector de fabricar brida roscada nueva inicia en "—" y contiene Fabricar según muestra', () => {
  const emptyFabricar = FABRICAR_BRIDA_OPTIONS.find((f) => f.value === '');
  assert.ok(emptyFabricar);
  assert.equal(emptyFabricar.label, '—');

  const values = FABRICAR_BRIDA_OPTIONS.map((f) => f.value);
  assert.ok(values.includes('segun_muestra'));
  assert.equal(FABRICAR_BRIDA_OPTIONS.length, 2);
});

test('R-WS-34: getWorkshopConfigForComponent resuelve correctamente Brida roscada y variantes', () => {
  const bridaRoscadaConf = getWorkshopConfigForComponent('Brida roscada');
  assert.ok(bridaRoscadaConf);
  assert.equal(bridaRoscadaConf.pieceKind, 'brida');
  assert.equal(bridaRoscadaConf.title, 'Ficha de evaluación de taller (Brida roscada)');
  assert.equal(bridaRoscadaConf.fabricarLabel, 'Fabricar brida roscada nueva:');

  const bridaConf = getWorkshopConfigForComponent('Brida');
  assert.ok(bridaConf);
  assert.equal(bridaConf.pieceKind, 'brida');

  const bridaUpperConf = getWorkshopConfigForComponent('BRIDA ROSCADA');
  assert.ok(bridaUpperConf);
  assert.equal(bridaUpperConf.pieceKind, 'brida');
});

test('R-WS-35: Genera observaciones y recomendaciones técnicas para Brida roscada', () => {
  const state: WorkshopEvaluationState = {
    items: {
      diametro_exterior: {
        resultado: 'fuera_servicio',
        recomendacion: 'rectificado',
      },
      diametro_roscado: {
        resultado: 'deformacion',
        recomendacion: 'rectificar_roscado',
      },
      ranuras_agujeros_llave: {
        resultado: 'otro',
        recomendacion: 'relleno_maquinado',
      },
    },
    fabricarBrida: 'segun_muestra',
  };

  const bridaConfig = getWorkshopConfigForComponent('Brida roscada')!;
  const { comentarios, recomendaciones } = generateWorkshopTexts(
    state,
    bridaConfig.config,
    bridaConfig.fabricarOptions
  );

  assert.equal(comentarios.length, 4);
  assert.ok(comentarios[0].includes('Diámetro exterior de brida fuera de servicio'));
  assert.ok(comentarios[1].includes('Diámetro roscado de brida presenta deformación'));
  assert.ok(comentarios[2].includes('Ranuras o agujeros para llave de brida presentan desgaste o melladuras'));
  assert.ok(comentarios[3].includes('Brida presenta desgaste/daño crítico no recuperable'));

  assert.equal(recomendaciones.length, 4);
  assert.ok(recomendaciones[0].includes('Rectificar diámetro exterior de brida'));
  assert.ok(recomendaciones[1].includes('Repasar y rectificar hilos de rosca de brida'));
  assert.ok(recomendaciones[2].includes('Rellenar y maquinar ranuras y agujeros para llave de brida'));
  assert.ok(recomendaciones[3].includes('Fabricar nueva brida roscada según muestra y tolerancias dimensionales'));
});

test('R-WS-36: getWorkshopConfigForComponent resuelve correctamente Sobre-tapa / Porta-Tapa con su propia ficha y no la de Tapa principal', () => {
  const piezasSobreTapa = [
    'Sobre-tapa',
    'sobre-tapa',
    'Sobretapa',
    'sobretapa',
    'Sobre tapa',
    'sobre tapa',
    'Porta-tapa',
    'porta-tapa',
    'Portatapa',
    'portatapa',
    'Sobre-tapa / Porta-Tapa',
    'sobre-tapa / porta-tapa',
    'Tapa de cuerpo',
    'tapa de cuerpo',
  ];

  for (const pieza of piezasSobreTapa) {
    const config = getWorkshopConfigForComponent(pieza);
    assert.ok(config, `La pieza "${pieza}" debe tener ficha asignada`);
    assert.equal(
      config.pieceKind,
      'sobre_tapa',
      `La pieza "${pieza}" debe ser de tipo sobre_tapa y no tapa`
    );
    assert.equal(
      config.title,
      'Ficha de evaluación de taller (Sobre-tapa / Porta-Tapa)'
    );
    assert.equal(
      config.fabricarLabel,
      'Fabricar sobre-tapa nueva:'
    );
  }
});

test('R-WS-37: Configuración de evaluación para Sobre-tapa contiene las 3 partes requeridas de taller', () => {
  assert.equal(SOBRE_TAPA_CHECKLIST_CONFIG.length, 3);

  const ids = SOBRE_TAPA_CHECKLIST_CONFIG.map((c) => c.id);
  assert.ok(ids.includes('diametro_exterior'));
  assert.ok(ids.includes('diametro_roscado'));
  assert.ok(ids.includes('diametro_sellado_sobretapa'));

  const labels = SOBRE_TAPA_CHECKLIST_CONFIG.map((c) => c.label);
  assert.ok(labels.includes('Ø Exterior'));
  assert.ok(labels.includes('Ø roscado'));
  assert.ok(labels.includes('Ø de sellado sobre/porta Tapa'));
});

test('R-WS-38: Todas las partes de la ficha de Sobre-tapa inician en "—" y tienen "OK" disponible', () => {
  for (const row of SOBRE_TAPA_CHECKLIST_CONFIG) {
    const emptyResult = row.resultadoOptions.find((r) => r.value === '');
    assert.ok(emptyResult, `La fila ${row.label} debe tener opción vacía`);
    assert.equal(emptyResult.label, '—');

    const okResult = row.resultadoOptions.find((r) => r.value === 'ok');
    assert.ok(okResult, `La fila ${row.label} debe tener opción OK`);
    assert.equal(okResult.label, 'OK');

    const emptyRec = row.recomendacionOptions.find((r) => r.value === '');
    assert.ok(emptyRec, `La recomendación de la fila ${row.label} debe tener opción vacía`);
    assert.equal(emptyRec.label, '—');
  }
});

test('R-WS-39: Opciones de recomendaciones de Sobre-tapa incluyen Limpieza, Rectificado/Rectificar roscado/Modificar aloj., y Rell. /Maqu.', () => {
  const ext = SOBRE_TAPA_CHECKLIST_CONFIG.find((c) => c.id === 'diametro_exterior');
  assert.ok(ext);
  const extRecs = ext.recomendacionOptions.map((r) => r.value);
  assert.ok(extRecs.includes('limpieza'));
  assert.ok(extRecs.includes('rectificado'));
  assert.ok(extRecs.includes('relleno_maquinado'));

  const rosca = SOBRE_TAPA_CHECKLIST_CONFIG.find((c) => c.id === 'diametro_roscado');
  assert.ok(rosca);
  const roscaRecs = rosca.recomendacionOptions.map((r) => r.value);
  assert.ok(roscaRecs.includes('limpieza'));
  assert.ok(roscaRecs.includes('rectificar_roscado'));
  assert.ok(roscaRecs.includes('relleno_maquinado'));

  const sellado = SOBRE_TAPA_CHECKLIST_CONFIG.find((c) => c.id === 'diametro_sellado_sobretapa');
  assert.ok(sellado);
  const selladoRecs = sellado.recomendacionOptions.map((r) => r.value);
  assert.ok(selladoRecs.includes('limpieza'));
  assert.ok(selladoRecs.includes('modificar_alojamiento'));
  assert.ok(selladoRecs.includes('relleno_maquinado'));
});

test('R-WS-40: Selector de fabricar sobre-tapa nueva inicia en "—" y contiene Fabricar según muestra', () => {
  const emptyFabricar = FABRICAR_SOBRE_TAPA_OPTIONS.find((f) => f.value === '');
  assert.ok(emptyFabricar);
  assert.equal(emptyFabricar.label, '—');

  const values = FABRICAR_SOBRE_TAPA_OPTIONS.map((f) => f.value);
  assert.ok(values.includes('segun_muestra'));
  assert.equal(FABRICAR_SOBRE_TAPA_OPTIONS.length, 2);
});

test('R-WS-41: Genera observaciones y recomendaciones técnicas para Sobre-tapa', () => {
  const state: WorkshopEvaluationState = {
    items: {
      diametro_exterior: {
        resultado: 'fuera_servicio',
        recomendacion: 'rectificado',
      },
      diametro_roscado: {
        resultado: 'deformacion',
        recomendacion: 'rectificar_roscado',
      },
      diametro_sellado_sobretapa: {
        resultado: 'desgaste_rayaduras',
        recomendacion: 'modificar_alojamiento',
      },
    },
    fabricarSobreTapa: 'segun_muestra',
  };

  const sobreTapaConfig = getWorkshopConfigForComponent('Sobre-tapa')!;
  const { comentarios, recomendaciones } = generateWorkshopTexts(
    state,
    sobreTapaConfig.config,
    sobreTapaConfig.fabricarOptions
  );

  assert.equal(comentarios.length, 4);
  assert.ok(comentarios[0].includes('Diámetro exterior de sobre-tapa fuera de servicio'));
  assert.ok(comentarios[1].includes('Diámetro roscado de sobre-tapa presenta deformación'));
  assert.ok(comentarios[2].includes('Diámetro de sellado de sobre-tapa presenta desgaste y rayaduras'));
  assert.ok(comentarios[3].includes('Sobre-tapa presenta desgaste/daño crítico no recuperable'));

  assert.equal(recomendaciones.length, 4);
  assert.ok(recomendaciones[0].includes('Rectificar diámetro exterior de sobre-tapa'));
  assert.ok(recomendaciones[1].includes('Repasar y rectificar hilos de rosca de sobre-tapa'));
  assert.ok(recomendaciones[2].includes('Modificar y rectificar zona de sellado y alojamiento de sobre-tapa'));
  assert.ok(recomendaciones[3].includes('Fabricar nueva sobre-tapa según muestra y tolerancias dimensionales'));
});

test('R-WS-42: Configuración de evaluación para Cuerpo intermedio contiene las 6 partes requeridas de taller', () => {
  assert.equal(CUERPO_INTERMEDIO_CHECKLIST_CONFIG.length, 6);

  const ids = CUERPO_INTERMEDIO_CHECKLIST_CONFIG.map((c) => c.id);
  assert.ok(ids.includes('sup_cromada'));
  assert.ok(ids.includes('sup_interior'));
  assert.ok(ids.includes('pestana_apoyo_sello'));
  assert.ok(ids.includes('diametro_sellado_tapa'));
  assert.ok(ids.includes('diametro_roscado'));
  assert.ok(ids.includes('alojamiento_sellos'));

  const labels = CUERPO_INTERMEDIO_CHECKLIST_CONFIG.map((c) => c.label);
  assert.ok(labels.includes('Sup. cromada (rayaduras)'));
  assert.ok(labels.includes('Sup. interior (rayaduras)'));
  assert.ok(labels.includes('Pestaña apoyo de sello principal'));
  assert.ok(labels.includes('Ø de sellado para tapa'));
  assert.ok(labels.includes('Ø roscado'));
  assert.ok(labels.includes('Aloj. de sellos'));
});

test('R-WS-43: Todas las partes de la ficha de Cuerpo intermedio inician en "—" y tienen opciones disponibles', () => {
  for (const row of CUERPO_INTERMEDIO_CHECKLIST_CONFIG) {
    const emptyResult = row.resultadoOptions.find((r) => r.value === '');
    assert.ok(emptyResult, `La fila ${row.label} debe tener opción vacía`);
    assert.equal(emptyResult.label, '—');

    const emptyRec = row.recomendacionOptions.find((r) => r.value === '');
    assert.ok(emptyRec, `La recomendación de la fila ${row.label} debe tener opción vacía`);
    assert.equal(emptyRec.label, '—');
  }
});

test('R-WS-44: Selector de fabricar cuerpo intermedio nuevo inicia en "—" y contiene Tubo cromado y Barra perforada', () => {
  const emptyFabricar = FABRICAR_CUERPO_INTERMEDIO_OPTIONS.find((f) => f.value === '');
  assert.ok(emptyFabricar);
  assert.equal(emptyFabricar.label, '—');

  const values = FABRICAR_CUERPO_INTERMEDIO_OPTIONS.map((f) => f.value);
  assert.ok(values.includes('tubo_cromado'));
  assert.ok(values.includes('barra_perforada'));
  assert.equal(FABRICAR_CUERPO_INTERMEDIO_OPTIONS.length, 3);
});

test('R-WS-45: getWorkshopConfigForComponent resuelve correctamente Cuerpo intermedio y variantes telescópicas', () => {
  const conf1 = getWorkshopConfigForComponent('Cuerpo intermedio');
  assert.ok(conf1);
  assert.equal(conf1.pieceKind, 'cuerpo_intermedio');
  assert.equal(conf1.title, 'Ficha de evaluación de taller (Cuerpo intermedio)');
  assert.equal(conf1.fabricarLabel, 'Fabricar cuerpo intermedio nuevo:');

  const conf2 = getWorkshopConfigForComponent('Cuerpo intermedio 1 - Etapa 1');
  assert.ok(conf2);
  assert.equal(conf2.pieceKind, 'cuerpo_intermedio');

  const conf3 = getWorkshopConfigForComponent('Intermedio');
  assert.ok(conf3);
  assert.equal(conf3.pieceKind, 'cuerpo_intermedio');
});

test('R-WS-46: Opciones de bruñido y cromado en Cuerpo intermedio coinciden con el formato de taller', () => {
  const supCromada = CUERPO_INTERMEDIO_CHECKLIST_CONFIG.find((c) => c.id === 'sup_cromada')!;
  const recsCromada = supCromada.recomendacionOptions.map((r) => r.value);
  assert.ok(recsCromada.includes('pulido'));
  assert.ok(recsCromada.includes('cromado'));

  const supInterior = CUERPO_INTERMEDIO_CHECKLIST_CONFIG.find((c) => c.id === 'sup_interior')!;
  assert.equal(supInterior.recomendacionPrefix, 'Bruñido:');
  const recsInterior = supInterior.recomendacionOptions.map((r) => r.value);
  assert.ok(recsInterior.includes('minimo'));
  assert.ok(recsInterior.includes('regular'));
  assert.ok(recsInterior.includes('oversize'));
});

test('R-WS-47: Genera observaciones y recomendaciones técnicas para Cuerpo intermedio', () => {
  const state: WorkshopEvaluationState = {
    items: {
      sup_cromada: {
        resultado: 'profundas',
        recomendacion: 'cromado',
      },
      sup_interior: {
        resultado: 'desgarros',
        recomendacion: 'oversize',
      },
      pestana_apoyo_sello: {
        resultado: 'fuera_tolerancia',
        recomendacion: 'rectificado',
      },
      diametro_sellado_tapa: {
        resultado: 'desgaste_rayaduras',
        recomendacion: 'relleno_maquinado',
      },
      diametro_roscado: {
        resultado: 'fuera_servicio',
        recomendacion: 'rectificado',
      },
      alojamiento_sellos: {
        resultado: 'deformacion',
        recomendacion: 'rectificado',
      },
    },
    fabricarCuerpoIntermedio: 'tubo_cromado',
  };

  const interConfig = getWorkshopConfigForComponent('Cuerpo intermedio')!;
  const { comentarios, recomendaciones } = generateWorkshopTexts(
    state,
    interConfig.config,
    interConfig.fabricarOptions
  );

  assert.equal(comentarios.length, 7);
  assert.ok(comentarios[0].includes('Superficie cromada de cuerpo intermedio presenta rayaduras profundas'));
  assert.ok(comentarios[1].includes('Superficie interior de cuerpo intermedio presenta desgarros'));
  assert.ok(comentarios[2].includes('Pestaña de apoyo de sello principal de cuerpo intermedio fuera de tolerancia'));
  assert.ok(comentarios[3].includes('Diámetro de sellado para tapa de cuerpo intermedio presenta desgaste y rayaduras'));
  assert.ok(comentarios[4].includes('Diámetro roscado de cuerpo intermedio fuera de servicio'));
  assert.ok(comentarios[5].includes('Alojamiento de sellos de cuerpo intermedio presenta deformación'));
  assert.ok(comentarios[6].includes('Cuerpo intermedio presenta daño crítico no recuperable'));

  assert.equal(recomendaciones.length, 7);
  assert.ok(recomendaciones[0].includes('Efectuar descromado, rectificado de preparación, cromado duro'));
  assert.ok(recomendaciones[1].includes('Realizar bruñido oversize en cuerpo intermedio'));
  assert.ok(recomendaciones[2].includes('Rectificar pestaña de apoyo de sello principal de cuerpo intermedio'));
  assert.ok(recomendaciones[3].includes('Rellenar y maquinar diámetro de sellado para tapa de cuerpo intermedio'));
  assert.ok(recomendaciones[4].includes('Repasar y rectificar hilos de rosca de cuerpo intermedio'));
  assert.ok(recomendaciones[5].includes('Rectificar y acondicionar alojamientos de sellos de cuerpo intermedio'));
  assert.ok(recomendaciones[6].includes('Fabricar nuevo cuerpo intermedio en tubo cromado según muestra'));
});






