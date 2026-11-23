import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildApp} from '../src/local/app.js';

test('R190: generate-conclusions valida componentes vacíos y responde con 400', async () => {
  const app = buildApp();
  const res = await app.inject({
    method: 'POST',
    url: '/api/local/generate-conclusions',
    payload: {componentes: []}
  });
  assert.equal(res.statusCode, 400);
  const data = res.json();
  assert.ok(data.error.includes('No se enviaron componentes'));
});

test('R190: generate-conclusions sin GEMINI_API_KEY responde con configured=false y extracción heurística', async () => {
  const savedKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const app = buildApp();
    const res = await app.inject({
      method: 'POST',
      url: '/api/local/generate-conclusions',
      payload: {
        componentes: [
          {
            tipo: 'Vástago',
            posicion: 'Vástago principal',
            comentario: 'Picaduras de corrosión severa en carrera de trabajo.',
            recomendacion: 'Solicitar cromado con rectificado previo. Reemplazar kit de sellos.'
          },
          {
            tipo: 'Cilindro / camisa',
            comentario: 'Rayas longitudinales en tercio medio.',
            recomendacion: 'Bruñir diámetro interior hasta eliminar imperfecciones.'
          }
        ]
      }
    });
    assert.equal(res.statusCode, 200);
    const data = res.json();
    assert.equal(data.configured, false);
    assert.ok(Array.isArray(data.maquinados));
    assert.ok(Array.isArray(data.conclusiones));
    // Verifica que se colocó la recomendación de maquinado tal cual (verbatim)
    assert.ok(data.maquinados.includes('Bruñir diámetro interior hasta eliminar imperfecciones.'));
    // Verifica que NO se incluyó el cambio de kit de sellos en maquinados
    assert.ok(!data.maquinados.some((m: string) => /kit de sellos/i.test(m)));
    // Y que las conclusiones son breves y contienen la condición pericial factual sin suposiciones
    assert.ok(data.conclusiones.length > 0);
    assert.ok(data.conclusiones.some((c: string) => /Vástago.*Picaduras/i.test(c)));
    // Verifica conclusión resolutiva de maquinados
    assert.ok(data.conclusiones.some((c: string) => /Ejecutar los maquinados|tolerancias operativas/i.test(c)));
    // Verifica conclusión resolutiva de sellos y piezas de desgaste
    assert.ok(data.conclusiones.some((c: string) => /elementos sellantes|piezas de desgaste|estanqueidad/i.test(c)));
  } finally {
    if (savedKey) process.env.GEMINI_API_KEY = savedKey;
  }
});

test('R190: preserva todas las recomendaciones de maquinado sin omitir componentes secundarios', async () => {
  const savedKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const app = buildApp();
    const res = await app.inject({
      method: 'POST',
      url: '/api/local/generate-conclusions',
      payload: {
        componentes: [
          {
            tipo: 'Cilindro / camisa',
            comentario: 'Rayaduras en diámetro interior.',
            recomendacion: 'Bruñir diámetro interior hasta eliminar imperfecciones.'
          },
          {
            tipo: 'Cáncamo / ojo posterior',
            comentario: 'Desgaste severo en alojamiento.',
            recomendacion: 'Rellenar y barrenar alojamiento de cáncamo posterior.'
          },
          {
            tipo: 'Tomas hidráulicas',
            comentario: 'Corrosión en caras de contacto.',
            recomendacion: 'Rectificar cara de asiento de tomas hidráulicas.'
          }
        ]
      }
    });
    assert.equal(res.statusCode, 200);
    const data = res.json();
    assert.equal(data.maquinados.length, 3);
    assert.ok(data.maquinados.includes('Bruñir diámetro interior hasta eliminar imperfecciones.'));
    assert.ok(data.maquinados.includes('Rellenar y barrenar alojamiento de cáncamo posterior.'));
    assert.ok(data.maquinados.includes('Rectificar cara de asiento de tomas hidráulicas.'));
  } finally {
    if (savedKey) process.env.GEMINI_API_KEY = savedKey;
  }
});
