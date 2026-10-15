// ============================================================================
// MATRIZ MAESTRA HPI v4 — CATÁLOGO DE HALLAZGOS, ZONAS Y RECOMENDACIONES
// Generado automáticamente a partir de la especificación técnica oficial
// ============================================================================

export interface HallazgoCatalogo {
  id: string;
  familia: string;
  componente: string;
  zonaSugerida: string;
  hallazgo: string;
  aplicaSeveridad: boolean;
  requiereMedicion: boolean;
  redaccionBase: string;
  estado: string;
}

export interface ZonaCatalogo {
  componente: string;
  idZona: string;
  zona: string;
  requiereMedicion: string;
}

export interface RecomendacionCatalogo {
  id: string;
  recomendacion: string;
  familia: string;
  objeto: string;
  criterio: string;
}

export interface ReglaHallazgoRecomendacion {
  idRegla: string;
  idHallazgo: string;
  contexto: string;
  idRecomendacion: string;
  prioridad: string;
  condicion: string;
}

export const CATALOGO_HALLAZGOS: HallazgoCatalogo[] = [
  {
    "id": "DS-001",
    "familia": "Daño superficial",
    "componente": "Cilindro / camisa",
    "zonaSugerida": "Superficie interna / longitud bruñida",
    "hallazgo": "Rayadura",
    "aplicaSeveridad": true,
    "requiereMedicion": true,
    "redaccionBase": "La superficie interna presenta {severidad} rayaduras en {extension} de la longitud bruñida.",
    "estado": "Documentado"
  },
  {
    "id": "DS-002",
    "familia": "Daño superficial",
    "componente": "Vástago",
    "zonaSugerida": "Superficie cromada",
    "hallazgo": "Rayadura",
    "aplicaSeveridad": true,
    "requiereMedicion": true,
    "redaccionBase": "La superficie cromada presenta {severidad} rayaduras en {extension}.",
    "estado": "Documentado"
  },
  {
    "id": "DS-003",
    "familia": "Daño superficial",
    "componente": "Vástago",
    "zonaSugerida": "Superficie cromada",
    "hallazgo": "Picadura",
    "aplicaSeveridad": true,
    "requiereMedicion": true,
    "redaccionBase": "La superficie cromada presenta {severidad} picaduras en {extension}.",
    "estado": "Documentado"
  },
  {
    "id": "DS-004",
    "familia": "Daño superficial",
    "componente": "Cilindro / camisa",
    "zonaSugerida": "Superficie interna",
    "hallazgo": "Picadura",
    "aplicaSeveridad": true,
    "requiereMedicion": true,
    "redaccionBase": "La superficie interna presenta {severidad} picaduras en {extension}.",
    "estado": "Documentado"
  },
  {
    "id": "DS-005",
    "familia": "Daño superficial",
    "componente": "Cilindro / camisa",
    "zonaSugerida": "Superficie interna / longitud bruñida",
    "hallazgo": "Desgarro",
    "aplicaSeveridad": true,
    "requiereMedicion": true,
    "redaccionBase": "La superficie interna presenta {severidad} desgarros en {extension}.",
    "estado": "Documentado"
  },
  {
    "id": "DS-006",
    "familia": "Daño superficial",
    "componente": "Cuerpo intermedio",
    "zonaSugerida": "Superficie cromada",
    "hallazgo": "Picadura por golpe",
    "aplicaSeveridad": true,
    "requiereMedicion": true,
    "redaccionBase": "El cuerpo intermedio presenta picaduras por golpes en {extension} de la longitud cromada.",
    "estado": "Documentado"
  },
  {
    "id": "DS-007",
    "familia": "Daño superficial",
    "componente": "Cáncamo",
    "zonaSugerida": "Caras del cáncamo",
    "hallazgo": "Desgaste",
    "aplicaSeveridad": true,
    "requiereMedicion": true,
    "redaccionBase": "El cáncamo presenta desgaste en {extension}.",
    "estado": "Documentado"
  },
  {
    "id": "DS-008",
    "familia": "Daño superficial",
    "componente": "Bocina",
    "zonaSugerida": "Superficie de contacto",
    "hallazgo": "Desgaste",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "La bocina presenta desgaste en la superficie de contacto.",
    "estado": "Documentado"
  },
  {
    "id": "DS-009",
    "familia": "Daño superficial",
    "componente": "Bocina",
    "zonaSugerida": "Superficie de contacto",
    "hallazgo": "Desgarro",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "La bocina presenta {severidad} desgarro en la superficie de contacto.",
    "estado": "Documentado"
  },
  {
    "id": "DS-010",
    "familia": "Daño superficial",
    "componente": "Pistón",
    "zonaSugerida": "Superficie / caras",
    "hallazgo": "Rayadura",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "El pistón presenta rayaduras en {ubicacion}.",
    "estado": "Propuesto para validar"
  },
  {
    "id": "DS-011",
    "familia": "Daño superficial",
    "componente": "Tapa",
    "zonaSugerida": "Superficie / cara de apoyo",
    "hallazgo": "Golpe",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "La tapa presenta golpes en {ubicacion}.",
    "estado": "Propuesto para validar"
  },
  {
    "id": "DS-012",
    "familia": "Daño superficial",
    "componente": "Soporte de cañería",
    "zonaSugerida": "Cuerpo del soporte",
    "hallazgo": "Deformación por golpe",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "El soporte de la cañería presenta deformación por golpe.",
    "estado": "Documentado"
  },
  {
    "id": "DS-013",
    "familia": "Daño superficial",
    "componente": "Cilindro / camisa",
    "zonaSugerida": "Superficie interna",
    "hallazgo": "Desgaste superficial",
    "aplicaSeveridad": true,
    "requiereMedicion": true,
    "redaccionBase": "La superficie interna presenta desgaste superficial en {extension}.",
    "estado": "Propuesto para validar"
  },
  {
    "id": "DS-014",
    "familia": "Daño superficial",
    "componente": "Pistón",
    "zonaSugerida": "Cara / superficie",
    "hallazgo": "Repujado",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "El pistón presenta repujado en {ubicacion}.",
    "estado": "Documentado en análisis previo"
  },
  {
    "id": "DS-015",
    "familia": "Daño superficial",
    "componente": "Componente evaluado",
    "zonaSugerida": "Superficie afectada",
    "hallazgo": "Daño superficial",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "El componente presenta daño superficial en {ubicacion}: {observacion}.",
    "estado": "Reserva para casos no tipificados"
  },
  {
    "id": "CO-001",
    "familia": "Corrosión",
    "componente": "Cilindro / camisa",
    "zonaSugerida": "Superficie interna / longitud bruñida",
    "hallazgo": "Corrosión interna",
    "aplicaSeveridad": true,
    "requiereMedicion": true,
    "redaccionBase": "El cilindro presenta corrosión interna {severidad} en {extension}.",
    "estado": "Documentado"
  },
  {
    "id": "CO-002",
    "familia": "Corrosión",
    "componente": "Cilindro / camisa",
    "zonaSugerida": "Superficie externa",
    "hallazgo": "Corrosión externa",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "El cilindro presenta corrosión externa {severidad} en {extension}.",
    "estado": "Documentado"
  },
  {
    "id": "CO-003",
    "familia": "Corrosión",
    "componente": "Vástago",
    "zonaSugerida": "Superficie cromada",
    "hallazgo": "Corrosión",
    "aplicaSeveridad": true,
    "requiereMedicion": true,
    "redaccionBase": "La superficie cromada del vástago presenta corrosión en {extension}.",
    "estado": "Documentado en análisis previo"
  },
  {
    "id": "CO-004",
    "familia": "Corrosión",
    "componente": "Tapa",
    "zonaSugerida": "Canal de sello",
    "hallazgo": "Corrosión en canal de sello",
    "aplicaSeveridad": true,
    "requiereMedicion": true,
    "redaccionBase": "El canal de sello presenta corrosión.",
    "estado": "Documentado en análisis previo"
  },
  {
    "id": "CO-005",
    "familia": "Corrosión",
    "componente": "Tapa / block de tomas",
    "zonaSugerida": "Cara de toma",
    "hallazgo": "Corrosión en cara de toma",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "La cara de toma presenta corrosión.",
    "estado": "Documentado en análisis previo"
  },
  {
    "id": "CO-006",
    "familia": "Corrosión",
    "componente": "Componente evaluado",
    "zonaSugerida": "Rosca",
    "hallazgo": "Corrosión en rosca",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "La rosca presenta corrosión.",
    "estado": "Propuesto para validar"
  },
  {
    "id": "CO-007",
    "familia": "Corrosión",
    "componente": "Componente evaluado",
    "zonaSugerida": "Zona localizada",
    "hallazgo": "Oxidación",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "El componente presenta oxidación en {ubicacion}.",
    "estado": "Propuesto para validar"
  },
  {
    "id": "DM-001",
    "familia": "Dimensional / geometría",
    "componente": "Cilindro / camisa",
    "zonaSugerida": "Diámetro interior",
    "hallazgo": "Ovalidad (ovoidado)",
    "aplicaSeveridad": true,
    "requiereMedicion": true,
    "redaccionBase": "Se evidencia ovalidad en el diámetro interior del cilindro.",
    "estado": "Documentado"
  },
  {
    "id": "DM-002",
    "familia": "Dimensional / geometría",
    "componente": "Cilindro / camisa",
    "zonaSugerida": "Diámetro interior / longitud bruñida",
    "hallazgo": "Conicidad",
    "aplicaSeveridad": true,
    "requiereMedicion": true,
    "redaccionBase": "El diámetro interior presenta conicidad.",
    "estado": "Documentado"
  },
  {
    "id": "DM-003",
    "familia": "Dimensional / geometría",
    "componente": "Vástago",
    "zonaSugerida": "Eje longitudinal",
    "hallazgo": "Flexión",
    "aplicaSeveridad": true,
    "requiereMedicion": true,
    "redaccionBase": "El vástago presenta flexión {severidad}.",
    "estado": "Documentado"
  },
  {
    "id": "DM-004",
    "familia": "Dimensional / geometría",
    "componente": "Cilindro / camisa",
    "zonaSugerida": "Alojamiento de rótula",
    "hallazgo": "Alojamiento fuera de medida",
    "aplicaSeveridad": false,
    "requiereMedicion": true,
    "redaccionBase": "El alojamiento de la rótula se encuentra fuera de medida.",
    "estado": "Documentado"
  },
  {
    "id": "DM-005",
    "familia": "Dimensional / geometría",
    "componente": "Vástago",
    "zonaSugerida": "Alojamiento de rótula",
    "hallazgo": "Alojamiento fuera de medida",
    "aplicaSeveridad": false,
    "requiereMedicion": true,
    "redaccionBase": "El alojamiento de la rótula se encuentra fuera de medida.",
    "estado": "Documentado"
  },
  {
    "id": "DM-006",
    "familia": "Dimensional / geometría",
    "componente": "Cilindro / camisa",
    "zonaSugerida": "Alojamiento de bocina",
    "hallazgo": "Alojamiento fuera de medida",
    "aplicaSeveridad": false,
    "requiereMedicion": true,
    "redaccionBase": "El alojamiento de la bocina se encuentra fuera de medida.",
    "estado": "Documentado en análisis previo"
  },
  {
    "id": "DM-007",
    "familia": "Dimensional / geometría",
    "componente": "Componente evaluado",
    "zonaSugerida": "Diámetro / zona funcional",
    "hallazgo": "Fuera de tolerancia",
    "aplicaSeveridad": false,
    "requiereMedicion": true,
    "redaccionBase": "La dimensión evaluada se encuentra fuera de tolerancia.",
    "estado": "Documentado"
  },
  {
    "id": "DM-008",
    "familia": "Dimensional / geometría",
    "componente": "Componente evaluado",
    "zonaSugerida": "Dimensión especificada",
    "hallazgo": "Fuera de medida",
    "aplicaSeveridad": false,
    "requiereMedicion": true,
    "redaccionBase": "La dimensión evaluada se encuentra fuera de medida.",
    "estado": "Documentado"
  },
  {
    "id": "DM-009",
    "familia": "Dimensional / geometría",
    "componente": "Rótula / alojamiento",
    "zonaSugerida": "Unión / alojamiento",
    "hallazgo": "Juego excesivo",
    "aplicaSeveridad": false,
    "requiereMedicion": true,
    "redaccionBase": "Se evidencia juego excesivo en la unión de la rótula.",
    "estado": "Documentado"
  },
  {
    "id": "DM-010",
    "familia": "Dimensional / geometría",
    "componente": "Componente evaluado",
    "zonaSugerida": "Ajuste entre piezas",
    "hallazgo": "Holgura excesiva",
    "aplicaSeveridad": false,
    "requiereMedicion": true,
    "redaccionBase": "Se evidencia holgura excesiva entre los componentes.",
    "estado": "Propuesto para validar"
  },
  {
    "id": "DM-011",
    "familia": "Dimensional / geometría",
    "componente": "Componente evaluado",
    "zonaSugerida": "Diámetro / superficie funcional",
    "hallazgo": "Dentro de tolerancia",
    "aplicaSeveridad": false,
    "requiereMedicion": true,
    "redaccionBase": "La dimensión evaluada se encuentra dentro de tolerancia.",
    "estado": "Documentado"
  },
  {
    "id": "DM-012",
    "familia": "Dimensional / geometría",
    "componente": "Bocina",
    "zonaSugerida": "Diámetro interior",
    "hallazgo": "Ovalidad de bocina",
    "aplicaSeveridad": true,
    "requiereMedicion": true,
    "redaccionBase": "La bocina presenta ovalidad.",
    "estado": "Documentado en análisis previo"
  },
  {
    "id": "IE-001",
    "familia": "Integridad estructural",
    "componente": "Vástago",
    "zonaSugerida": "Cuerpo / zona próxima a espiga",
    "hallazgo": "Rotura",
    "aplicaSeveridad": false,
    "requiereMedicion": false,
    "redaccionBase": "El vástago presenta rotura en {ubicacion}.",
    "estado": "Documentado"
  },
  {
    "id": "IE-002",
    "familia": "Integridad estructural",
    "componente": "Cáncamo",
    "zonaSugerida": "Cuerpo del cáncamo",
    "hallazgo": "Rotura",
    "aplicaSeveridad": false,
    "requiereMedicion": false,
    "redaccionBase": "El cáncamo presenta rotura.",
    "estado": "Documentado en análisis previo"
  },
  {
    "id": "IE-003",
    "familia": "Integridad estructural",
    "componente": "Anillo porta sello",
    "zonaSugerida": "Cuerpo del anillo",
    "hallazgo": "Fisura",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "El anillo porta sello presenta una fisura en {ubicacion}.",
    "estado": "Documentado en análisis previo"
  },
  {
    "id": "IE-004",
    "familia": "Integridad estructural",
    "componente": "Cuerpo intermedio",
    "zonaSugerida": "Cuerpo / zona deformada",
    "hallazgo": "Desgarro severo con flexión",
    "aplicaSeveridad": true,
    "requiereMedicion": true,
    "redaccionBase": "El cuerpo intermedio presenta desgarro severo y flexión.",
    "estado": "Documentado en análisis previo"
  },
  {
    "id": "IE-005",
    "familia": "Integridad estructural",
    "componente": "Componente evaluado",
    "zonaSugerida": "Zona afectada",
    "hallazgo": "Fractura",
    "aplicaSeveridad": false,
    "requiereMedicion": false,
    "redaccionBase": "El componente presenta fractura en {ubicacion}.",
    "estado": "Propuesto para validar"
  },
  {
    "id": "IE-006",
    "familia": "Integridad estructural",
    "componente": "Componente evaluado",
    "zonaSugerida": "General",
    "hallazgo": "No evaluable",
    "aplicaSeveridad": false,
    "requiereMedicion": false,
    "redaccionBase": "No fue posible evaluar el componente por {motivo}.",
    "estado": "Propuesto para validar"
  },
  {
    "id": "RM-001",
    "familia": "Roscas y mecanizados",
    "componente": "Vástago",
    "zonaSugerida": "Rosca de espiga",
    "hallazgo": "Rosca deformada",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "Los hilos roscados de la espiga presentan deformación.",
    "estado": "Documentado"
  },
  {
    "id": "RM-002",
    "familia": "Roscas y mecanizados",
    "componente": "Componente evaluado",
    "zonaSugerida": "Rosca",
    "hallazgo": "Rosca deteriorada",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "La rosca presenta deterioro.",
    "estado": "Documentado en análisis previo"
  },
  {
    "id": "RM-003",
    "familia": "Roscas y mecanizados",
    "componente": "Componente evaluado",
    "zonaSugerida": "Agujero roscado",
    "hallazgo": "Agujero roscado deteriorado",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "El agujero roscado presenta deterioro.",
    "estado": "Documentado en análisis previo"
  },
  {
    "id": "RM-004",
    "familia": "Roscas y mecanizados",
    "componente": "Tapa / pistón",
    "zonaSugerida": "Canal de sello",
    "hallazgo": "Canal de sello deteriorado",
    "aplicaSeveridad": true,
    "requiereMedicion": true,
    "redaccionBase": "El canal de sello presenta deterioro.",
    "estado": "Documentado en análisis previo"
  },
  {
    "id": "RM-005",
    "familia": "Roscas y mecanizados",
    "componente": "Tapa / componente evaluado",
    "zonaSugerida": "Cara de apoyo / contacto",
    "hallazgo": "Cara de apoyo dañada",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "La cara de apoyo presenta daños en {ubicacion}.",
    "estado": "Propuesto para validar"
  },
  {
    "id": "RM-006",
    "familia": "Roscas y mecanizados",
    "componente": "Cáncamo / alojamiento",
    "zonaSugerida": "Alojamiento de bocina o rótula",
    "hallazgo": "Alojamiento desgastado",
    "aplicaSeveridad": true,
    "requiereMedicion": true,
    "redaccionBase": "El alojamiento presenta desgaste.",
    "estado": "Documentado en análisis previo"
  },
  {
    "id": "EL-001",
    "familia": "Elementos asociados",
    "componente": "Rótula",
    "zonaSugerida": "Superficie / articulación",
    "hallazgo": "Rótula desgastada",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "La rótula presenta desgaste.",
    "estado": "Documentado"
  },
  {
    "id": "EL-002",
    "familia": "Elementos asociados",
    "componente": "Rótula",
    "zonaSugerida": "Articulación",
    "hallazgo": "Rótula con juego",
    "aplicaSeveridad": false,
    "requiereMedicion": true,
    "redaccionBase": "La rótula presenta juego.",
    "estado": "Documentado"
  },
  {
    "id": "EL-003",
    "familia": "Elementos asociados",
    "componente": "Bocina",
    "zonaSugerida": "Superficie de contacto",
    "hallazgo": "Bocina desgastada",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "La bocina presenta desgaste.",
    "estado": "Documentado"
  },
  {
    "id": "EL-004",
    "familia": "Elementos asociados",
    "componente": "Cañería",
    "zonaSugerida": "Cuerpo de cañería",
    "hallazgo": "Cañería dañada",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "La cañería presenta daños en {ubicacion}.",
    "estado": "Propuesto para validar"
  },
  {
    "id": "EL-005",
    "familia": "Elementos asociados",
    "componente": "Toma / block de tomas",
    "zonaSugerida": "Toma",
    "hallazgo": "Toma corroída",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "La toma presenta corrosión.",
    "estado": "Documentado en análisis previo"
  },
  {
    "id": "EL-006",
    "familia": "Elementos asociados",
    "componente": "Soporte de cañería",
    "zonaSugerida": "Soporte",
    "hallazgo": "Soporte deformado",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "El soporte de la cañería presenta deformación.",
    "estado": "Documentado"
  },
  {
    "id": "EL-007",
    "familia": "Elementos asociados",
    "componente": "Perno",
    "zonaSugerida": "Rosca / cuerpo",
    "hallazgo": "Perno deteriorado",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "El perno presenta deterioro.",
    "estado": "Propuesto para validar"
  },
  {
    "id": "EL-008",
    "familia": "Elementos asociados",
    "componente": "Tapón",
    "zonaSugerida": "Cuerpo / rosca",
    "hallazgo": "Tapón deteriorado",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "El tapón presenta deterioro.",
    "estado": "Propuesto para validar"
  },
  {
    "id": "SE-001",
    "familia": "Sellado",
    "componente": "Kit de sellos",
    "zonaSugerida": "Sellos",
    "hallazgo": "Sellos desgastados",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "Los sellos presentan desgaste.",
    "estado": "Documentado"
  },
  {
    "id": "SE-002",
    "familia": "Sellado",
    "componente": "Limpiador",
    "zonaSugerida": "Labio / cuerpo",
    "hallazgo": "Limpiador desgastado",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "El limpiador presenta desgaste.",
    "estado": "Documentado en análisis previo"
  },
  {
    "id": "SE-003",
    "familia": "Sellado",
    "componente": "Pistón / tapa",
    "zonaSugerida": "Alojamiento de sello",
    "hallazgo": "Alojamiento de sello fuera de tolerancia",
    "aplicaSeveridad": false,
    "requiereMedicion": true,
    "redaccionBase": "El alojamiento del sello se encuentra fuera de tolerancia.",
    "estado": "Documentado en análisis previo"
  },
  {
    "id": "SE-004",
    "familia": "Sellado",
    "componente": "Componente evaluado",
    "zonaSugerida": "Elemento sellante",
    "hallazgo": "Elemento sellante deteriorado",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "El elemento sellante presenta deterioro.",
    "estado": "Documentado"
  },
  {
    "id": "ES-001",
    "familia": "Estado / condición",
    "componente": "Cilindro / camisa",
    "zonaSugerida": "General / interior",
    "hallazgo": "Buen estado",
    "aplicaSeveridad": false,
    "requiereMedicion": false,
    "redaccionBase": "El cilindro se encuentra en buen estado.",
    "estado": "Documentado"
  },
  {
    "id": "ES-002",
    "familia": "Estado / condición",
    "componente": "Componente evaluado",
    "zonaSugerida": "Superficie interna",
    "hallazgo": "Sin daños internos",
    "aplicaSeveridad": false,
    "requiereMedicion": false,
    "redaccionBase": "No se evidencian daños internos.",
    "estado": "Documentado"
  },
  {
    "id": "ES-003",
    "familia": "Estado / condición",
    "componente": "Componente evaluado",
    "zonaSugerida": "Superficie / zona evaluada",
    "hallazgo": "Reutilizable",
    "aplicaSeveridad": false,
    "requiereMedicion": false,
    "redaccionBase": "El componente se considera reutilizable, sujeto a validación técnica.",
    "estado": "Propuesto para validar"
  },
  {
    "id": "RC-001",
    "familia": "Recepción",
    "componente": "Componente principal",
    "zonaSugerida": "General",
    "hallazgo": "Componente incompleto",
    "aplicaSeveridad": false,
    "requiereMedicion": false,
    "redaccionBase": "El componente ingresa incompleto; detalle: {observacion}.",
    "estado": "Documentado en análisis previo"
  },
  {
    "id": "RC-002",
    "familia": "Recepción",
    "componente": "Componente / accesorio",
    "zonaSugerida": "Accesorio esperado",
    "hallazgo": "Accesorio faltante",
    "aplicaSeveridad": false,
    "requiereMedicion": false,
    "redaccionBase": "Se registra ausencia de {componente_accesorio} al momento de la recepción.",
    "estado": "Documentado"
  },
  {
    "id": "RC-003",
    "familia": "Recepción",
    "componente": "Componente / accesorio",
    "zonaSugerida": "General",
    "hallazgo": "Componente roto al ingreso",
    "aplicaSeveridad": false,
    "requiereMedicion": false,
    "redaccionBase": "El componente ingresa con rotura en {ubicacion}.",
    "estado": "Documentado"
  },
  {
    "id": "RC-004",
    "familia": "Recepción",
    "componente": "Componente / accesorio",
    "zonaSugerida": "General",
    "hallazgo": "Elemento recibido en buen estado",
    "aplicaSeveridad": false,
    "requiereMedicion": false,
    "redaccionBase": "El elemento recibido se encuentra en buen estado.",
    "estado": "Documentado"
  },
  {
    "id": "RC-005",
    "familia": "Recepción",
    "componente": "Componente / accesorio",
    "zonaSugerida": "Identificación",
    "hallazgo": "Pieza de otro modelo",
    "aplicaSeveridad": false,
    "requiereMedicion": false,
    "redaccionBase": "Se identifica una pieza correspondiente a otro modelo: {observacion}.",
    "estado": "Documentado en análisis previo"
  },
  {
    "id": "OT-001",
    "familia": "Otro / excepción",
    "componente": "Componente evaluado",
    "zonaSugerida": "Zona por especificar",
    "hallazgo": "Hallazgo no catalogado (excepción)",
    "aplicaSeveridad": true,
    "requiereMedicion": false,
    "redaccionBase": "{texto_tecnico_original}",
    "estado": "Reserva obligatoria para no forzar clasificaciones"
  }
];

export const ZONAS_POR_COMPONENTE: ZonaCatalogo[] = [
  {
    "componente": "Cilindro / camisa",
    "idZona": "Z-001",
    "zona": "Superficie interna",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cilindro / camisa",
    "idZona": "Z-002",
    "zona": "Longitud bruñida",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Cilindro / camisa",
    "idZona": "Z-003",
    "zona": "Diámetro interior (puntos/ejes de medición)",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Cilindro / camisa",
    "idZona": "Z-004",
    "zona": "Superficie externa",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cilindro / camisa",
    "idZona": "Z-005",
    "zona": "Diámetro exterior",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Cilindro / camisa",
    "idZona": "Z-006",
    "zona": "Diámetro de sellado",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Cilindro / camisa",
    "idZona": "Z-007",
    "zona": "Cara de toma",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cilindro / camisa",
    "idZona": "Z-008",
    "zona": "Rosca / agujero roscado",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cilindro / camisa",
    "idZona": "Z-009",
    "zona": "Tapa posterior / unión",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cilindro / camisa",
    "idZona": "Z-010",
    "zona": "Block de tomas",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cilindro / camisa",
    "idZona": "Z-011",
    "zona": "Tomas / puertos",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cilindro / camisa",
    "idZona": "Z-012",
    "zona": "Alojamiento de bocina",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Cilindro / camisa",
    "idZona": "Z-013",
    "zona": "Alojamiento de rótula",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Cilindro / camisa",
    "idZona": "Z-014",
    "zona": "Ojo / cáncamo / horquilla",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cilindro / camisa",
    "idZona": "Z-015",
    "zona": "Soporte de cañería",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cilindro / camisa",
    "idZona": "Z-016",
    "zona": "Zona de soldadura (si existe)",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Vástago",
    "idZona": "Z-017",
    "zona": "Superficie cromada",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Vástago",
    "idZona": "Z-018",
    "zona": "Longitud cromada",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Vástago",
    "idZona": "Z-019",
    "zona": "Diámetro cromado",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Vástago",
    "idZona": "Z-020",
    "zona": "Eje longitudinal (flexión)",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Vástago",
    "idZona": "Z-021",
    "zona": "Espiga",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Vástago",
    "idZona": "Z-022",
    "zona": "Rosca de espiga",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Vástago",
    "idZona": "Z-023",
    "zona": "Cáncamo / ojo / horquilla",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Vástago",
    "idZona": "Z-024",
    "zona": "Alojamiento de rótula",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Vástago",
    "idZona": "Z-025",
    "zona": "Alojamiento de bocina",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Vástago",
    "idZona": "Z-026",
    "zona": "Caras laterales",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Vástago",
    "idZona": "Z-027",
    "zona": "Zona de transición entre vástago y espiga",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cuerpo intermedio",
    "idZona": "Z-028",
    "zona": "Superficie cromada",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cuerpo intermedio",
    "idZona": "Z-029",
    "zona": "Longitud cromada",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Cuerpo intermedio",
    "idZona": "Z-030",
    "zona": "Superficie interna / diámetro interior",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Cuerpo intermedio",
    "idZona": "Z-031",
    "zona": "Longitud bruñida (si aplica)",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Cuerpo intermedio",
    "idZona": "Z-032",
    "zona": "Alojamiento de sellos",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Cuerpo intermedio",
    "idZona": "Z-033",
    "zona": "Alojamiento de bocina/rótula",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Cuerpo intermedio",
    "idZona": "Z-034",
    "zona": "Cara de apoyo",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cuerpo intermedio",
    "idZona": "Z-035",
    "zona": "Rosca / agujero roscado",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cuerpo intermedio",
    "idZona": "Z-036",
    "zona": "Zona de unión",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Tapa",
    "idZona": "Z-037",
    "zona": "Diámetro interior",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Tapa",
    "idZona": "Z-038",
    "zona": "Diámetro exterior",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Tapa",
    "idZona": "Z-039",
    "zona": "Canal de sello",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Tapa",
    "idZona": "Z-040",
    "zona": "Alojamiento de limpiador",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Tapa",
    "idZona": "Z-041",
    "zona": "Alojamiento de guía",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Tapa",
    "idZona": "Z-042",
    "zona": "Rosca / agujero roscado",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Tapa",
    "idZona": "Z-043",
    "zona": "Cara de toma",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Tapa",
    "idZona": "Z-044",
    "zona": "Cara axial / cara de apoyo",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Tapa",
    "idZona": "Z-045",
    "zona": "Alojamiento de bocina/rótula",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Tapa",
    "idZona": "Z-046",
    "zona": "Superficie externa",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Pistón",
    "idZona": "Z-047",
    "zona": "Diámetro exterior",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Pistón",
    "idZona": "Z-048",
    "zona": "Diámetro interior (si aplica)",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Pistón",
    "idZona": "Z-049",
    "zona": "Canal de sello",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Pistón",
    "idZona": "Z-050",
    "zona": "Pestaña / zona de apoyo",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Pistón",
    "idZona": "Z-051",
    "zona": "Caras axiales",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Pistón",
    "idZona": "Z-052",
    "zona": "Rosca / agujero roscado",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Pistón",
    "idZona": "Z-053",
    "zona": "Superficie de contacto",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Pistón",
    "idZona": "Z-054",
    "zona": "Zona de unión con vástago",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Bocina",
    "idZona": "Z-055",
    "zona": "Diámetro interior",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Bocina",
    "idZona": "Z-056",
    "zona": "Diámetro exterior",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Bocina",
    "idZona": "Z-057",
    "zona": "Superficie de contacto",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Bocina",
    "idZona": "Z-058",
    "zona": "Cara frontal",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Bocina",
    "idZona": "Z-059",
    "zona": "Longitud / ancho",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Bocina",
    "idZona": "Z-060",
    "zona": "Zona de ajuste en alojamiento",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Rótula",
    "idZona": "Z-061",
    "zona": "Superficie esférica / articulación",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Rótula",
    "idZona": "Z-062",
    "zona": "Diámetro exterior",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Rótula",
    "idZona": "Z-063",
    "zona": "Alojamiento / asiento",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Rótula",
    "idZona": "Z-064",
    "zona": "Juego de articulación",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Rótula",
    "idZona": "Z-065",
    "zona": "Caras laterales",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cáncamo / ojo / horquilla",
    "idZona": "Z-066",
    "zona": "Cuerpo",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cáncamo / ojo / horquilla",
    "idZona": "Z-067",
    "zona": "Diámetro interior del ojo",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Cáncamo / ojo / horquilla",
    "idZona": "Z-068",
    "zona": "Alojamiento de bocina/rótula",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Cáncamo / ojo / horquilla",
    "idZona": "Z-069",
    "zona": "Ancho de horquilla",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Cáncamo / ojo / horquilla",
    "idZona": "Z-070",
    "zona": "Caras internas de horquilla",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cáncamo / ojo / horquilla",
    "idZona": "Z-071",
    "zona": "Caras laterales",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cáncamo / ojo / horquilla",
    "idZona": "Z-072",
    "zona": "Zona de unión al componente",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cáncamo / ojo / horquilla",
    "idZona": "Z-073",
    "zona": "Rosca (si aplica)",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Anillo porta sello",
    "idZona": "Z-074",
    "zona": "Cuerpo del anillo",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Anillo porta sello",
    "idZona": "Z-075",
    "zona": "Canal / alojamiento de sello",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Anillo porta sello",
    "idZona": "Z-076",
    "zona": "Cara de apoyo",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Anillo porta sello",
    "idZona": "Z-077",
    "zona": "Superficie de contacto",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Anillo porta sello",
    "idZona": "Z-078",
    "zona": "Zona de unión",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Kit de sellos",
    "idZona": "Z-079",
    "zona": "Labio de sellado",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Kit de sellos",
    "idZona": "Z-080",
    "zona": "Superficie de contacto",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Kit de sellos",
    "idZona": "Z-081",
    "zona": "Sección del sello",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Kit de sellos",
    "idZona": "Z-082",
    "zona": "Junta tórica / O-ring",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Kit de sellos",
    "idZona": "Z-083",
    "zona": "Anillo guía / desgaste",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Kit de sellos",
    "idZona": "Z-084",
    "zona": "Raspador / limpiador",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Limpiador",
    "idZona": "Z-085",
    "zona": "Labio",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Limpiador",
    "idZona": "Z-086",
    "zona": "Cuerpo",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Limpiador",
    "idZona": "Z-087",
    "zona": "Alojamiento en tapa",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Limpiador",
    "idZona": "Z-088",
    "zona": "Superficie de contacto con vástago",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cañería",
    "idZona": "Z-089",
    "zona": "Cuerpo / tramo recto",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cañería",
    "idZona": "Z-090",
    "zona": "Curvas",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cañería",
    "idZona": "Z-091",
    "zona": "Extremos / conexiones",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cañería",
    "idZona": "Z-092",
    "zona": "Rosca",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cañería",
    "idZona": "Z-093",
    "zona": "Superficie de sellado",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Cañería",
    "idZona": "Z-094",
    "zona": "Zona de deformación",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Soporte de cañería",
    "idZona": "Z-095",
    "zona": "Cuerpo del soporte",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Soporte de cañería",
    "idZona": "Z-096",
    "zona": "Zona de fijación",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Soporte de cañería",
    "idZona": "Z-097",
    "zona": "Agujeros de montaje",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Soporte de cañería",
    "idZona": "Z-098",
    "zona": "Caras de apoyo",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Soporte de cañería",
    "idZona": "Z-099",
    "zona": "Zona deformada / golpeada",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Toma / block de tomas",
    "idZona": "Z-100",
    "zona": "Cara de toma",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Toma / block de tomas",
    "idZona": "Z-101",
    "zona": "Puerto / orificio",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Toma / block de tomas",
    "idZona": "Z-102",
    "zona": "Rosca",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Toma / block de tomas",
    "idZona": "Z-103",
    "zona": "Plano de sellado",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Toma / block de tomas",
    "idZona": "Z-104",
    "zona": "Cuerpo del block",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Toma / block de tomas",
    "idZona": "Z-105",
    "zona": "Zona de unión",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Perno / tornillería",
    "idZona": "Z-106",
    "zona": "Cuerpo",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Perno / tornillería",
    "idZona": "Z-107",
    "zona": "Rosca",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Perno / tornillería",
    "idZona": "Z-108",
    "zona": "Cabeza",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Perno / tornillería",
    "idZona": "Z-109",
    "zona": "Superficie de apoyo",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Perno / tornillería",
    "idZona": "Z-110",
    "zona": "Zona de corrosión/deformación",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Tapón",
    "idZona": "Z-111",
    "zona": "Cuerpo",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Tapón",
    "idZona": "Z-112",
    "zona": "Rosca",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Tapón",
    "idZona": "Z-113",
    "zona": "Cara de sellado",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Tapón",
    "idZona": "Z-114",
    "zona": "Zona de accionamiento",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Accesorios",
    "idZona": "Z-115",
    "zona": "Cuerpo",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Accesorios",
    "idZona": "Z-116",
    "zona": "Rosca",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Accesorios",
    "idZona": "Z-117",
    "zona": "Superficie de contacto",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Accesorios",
    "idZona": "Z-118",
    "zona": "Alojamiento",
    "requiereMedicion": "Sí"
  },
  {
    "componente": "Accesorios",
    "idZona": "Z-119",
    "zona": "Caras laterales",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Accesorios",
    "idZona": "Z-120",
    "zona": "Zona de unión",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Componente evaluado (genérico)",
    "idZona": "Z-121",
    "zona": "Zona por especificar",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Componente evaluado (genérico)",
    "idZona": "Z-122",
    "zona": "Superficie afectada",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Componente evaluado (genérico)",
    "idZona": "Z-123",
    "zona": "Dimensión funcional",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Componente evaluado (genérico)",
    "idZona": "Z-124",
    "zona": "Rosca / unión",
    "requiereMedicion": "Según hallazgo"
  },
  {
    "componente": "Componente evaluado (genérico)",
    "idZona": "Z-125",
    "zona": "Zona de daño estructural",
    "requiereMedicion": "Según hallazgo"
  }
];

export const CATALOGO_RECOMENDACIONES: RecomendacionCatalogo[] = [
  {
    "id": "REC-001",
    "recomendacion": "Limpieza técnica del componente",
    "familia": "Limpieza",
    "objeto": "General",
    "criterio": "Retirar contaminantes para facilitar inspección/medición; definir método compatible con el material."
  },
  {
    "id": "REC-002",
    "recomendacion": "Pulido de superficie",
    "familia": "Acabado superficial",
    "objeto": "Superficie funcional",
    "criterio": "Solo si el daño es superficial y existe material/remanente suficiente; confirmar que no altera dimensión funcional."
  },
  {
    "id": "REC-003",
    "recomendacion": "Bruñido interno mínimo para eliminar imperfecciones",
    "familia": "Recuperación de superficie interna",
    "objeto": "Camisa / cuerpo intermedio",
    "criterio": "Evaluar posibilidad de bruñido y sobremedida resultante frente a especificación aplicable."
  },
  {
    "id": "REC-004",
    "recomendacion": "Solicitar tubo microbruñido / reemplazar tubo",
    "familia": "Reemplazo de material base",
    "objeto": "Camisa",
    "criterio": "Aplicar cuando la condición dimensional/superficial no permita recuperación aceptable."
  },
  {
    "id": "REC-005",
    "recomendacion": "Solicitar cromado",
    "familia": "Recuperación de superficie cromada",
    "objeto": "Vástago / cuerpo intermedio",
    "criterio": "Condicionar a evaluación del sustrato, rectitud, dimensiones finales y proceso aprobado."
  },
  {
    "id": "REC-006",
    "recomendacion": "Rectificado de superficie",
    "familia": "Mecanizado",
    "objeto": "Superficie funcional",
    "criterio": "Solo cuando exista plano/medida final definida y material suficiente."
  },
  {
    "id": "REC-007",
    "recomendacion": "Rectificado de cara de toma",
    "familia": "Mecanizado",
    "objeto": "Cara de toma",
    "criterio": "Condicionar a planitud/estado de la cara y dimensiones disponibles."
  },
  {
    "id": "REC-008",
    "recomendacion": "Recuperar tapa posterior",
    "familia": "Recuperación / mecanizado",
    "objeto": "Tapa posterior",
    "criterio": "Requiere evaluación de daño, geometría y viabilidad de recuperación."
  },
  {
    "id": "REC-009",
    "recomendacion": "Fabricar tapa nueva",
    "familia": "Fabricación / reemplazo",
    "objeto": "Tapa",
    "criterio": "Aplicar si la recuperación no es viable o la geometría/material no cumple."
  },
  {
    "id": "REC-010",
    "recomendacion": "Fabricar bocina(s) nueva(s)",
    "familia": "Fabricación / reemplazo",
    "objeto": "Bocina",
    "criterio": "Aplicar por desgaste, desgarro u ovalidad fuera de criterio aceptable."
  },
  {
    "id": "REC-011",
    "recomendacion": "Recuperar alojamiento de bocina/rótula",
    "familia": "Recuperación de alojamiento",
    "objeto": "Alojamiento",
    "criterio": "Solo tras medición y decisión del responsable técnico."
  },
  {
    "id": "REC-012",
    "recomendacion": "Reemplazar alojamiento/componente no recuperable",
    "familia": "Reemplazo",
    "objeto": "Alojamiento / componente",
    "criterio": "Aplicar cuando no exista recuperación técnicamente aceptable."
  },
  {
    "id": "REC-013",
    "recomendacion": "Reemplazar vástago",
    "familia": "Reemplazo",
    "objeto": "Vástago",
    "criterio": "Considerar ante rotura, flexión no aceptable o daño que no permita recuperación aprobada."
  },
  {
    "id": "REC-014",
    "recomendacion": "Evaluar fabricación de vástago nuevo",
    "familia": "Fabricación / reemplazo",
    "objeto": "Vástago",
    "criterio": "Usar como alternativa técnica a la recuperación cuando corresponda."
  },
  {
    "id": "REC-015",
    "recomendacion": "Reemplazar componente fracturado",
    "familia": "Reemplazo",
    "objeto": "Componente estructural",
    "criterio": "Ante rotura/fractura, detener recomendación automática de recuperación y escalar a evaluación técnica."
  },
  {
    "id": "REC-016",
    "recomendacion": "Revisar integridad mediante inspección complementaria",
    "familia": "Inspección",
    "objeto": "Zona estructural",
    "criterio": "Cuando haya fisura, rotura o indicios de daño estructural."
  },
  {
    "id": "REC-017",
    "recomendacion": "Reemplazar kit de sellos",
    "familia": "Sellado",
    "objeto": "Kit de sellos",
    "criterio": "Cuando el informe recomienda recambio o se observa desgaste/daño; verificar kit correcto."
  },
  {
    "id": "REC-018",
    "recomendacion": "Reemplazar limpiador",
    "familia": "Sellado",
    "objeto": "Limpiador",
    "criterio": "Si está desgastado/dañado o el kit especificado lo incluye."
  },
  {
    "id": "REC-019",
    "recomendacion": "Revisar/recuperar canal de sello",
    "familia": "Recuperación de alojamiento",
    "objeto": "Canal de sello",
    "criterio": "Medir y comprobar estado; recuperar solo con procedimiento aprobado."
  },
  {
    "id": "REC-020",
    "recomendacion": "Cambiar pernos, arandelas y distanciadores",
    "familia": "Elementos de fijación",
    "objeto": "Tornillería",
    "criterio": "Si están deteriorados, faltantes o no cumplen el criterio de reutilización."
  },
  {
    "id": "REC-021",
    "recomendacion": "Reemplazar soporte de cañería",
    "familia": "Reemplazo",
    "objeto": "Soporte de cañería",
    "criterio": "Si está deformado/dañado y no se aprueba recuperación."
  },
  {
    "id": "REC-022",
    "recomendacion": "Recuperar soporte de cañería",
    "familia": "Recuperación",
    "objeto": "Soporte de cañería",
    "criterio": "Solo si la deformación es recuperable y se verifica ajuste/función."
  },
  {
    "id": "REC-023",
    "recomendacion": "Recuperar tomas / cara de toma",
    "familia": "Recuperación de mecanizado",
    "objeto": "Toma / block de tomas",
    "criterio": "Tras inspección de superficie, rosca y dimensiones."
  },
  {
    "id": "REC-024",
    "recomendacion": "Reemplazar cañería/accesorio dañado",
    "familia": "Reemplazo",
    "objeto": "Cañería / accesorio",
    "criterio": "Si hay daño que compromete conexión o integridad."
  },
  {
    "id": "REC-025",
    "recomendacion": "Reemplazar rótula",
    "familia": "Reemplazo",
    "objeto": "Rótula",
    "criterio": "Si existe desgaste/juego fuera del criterio técnico."
  },
  {
    "id": "REC-026",
    "recomendacion": "Reemplazar bocina",
    "familia": "Reemplazo",
    "objeto": "Bocina",
    "criterio": "Si desgaste/desgarro/ovalidad no admite reutilización."
  },
  {
    "id": "REC-027",
    "recomendacion": "Verificar dimensiones contra plano/especificación",
    "familia": "Control dimensional",
    "objeto": "Dimensión funcional",
    "criterio": "Registrar nominal, medida, tolerancia, unidad, instrumento/fecha si aplica."
  },
  {
    "id": "REC-028",
    "recomendacion": "Repetir medición en puntos/ejes definidos",
    "familia": "Control dimensional",
    "objeto": "Diámetro / geometría",
    "criterio": "Ante indicios de ovalidad, conicidad o resultados inconsistentes."
  },
  {
    "id": "REC-029",
    "recomendacion": "Revisar rectitud/alineación del vástago",
    "familia": "Control dimensional",
    "objeto": "Vástago",
    "criterio": "Ante indicio de flexión; registrar método y criterio de aceptación."
  },
  {
    "id": "REC-030",
    "recomendacion": "Evaluar reemplazo de cilindro/camisa",
    "familia": "Reemplazo mayor",
    "objeto": "Cilindro / camisa",
    "criterio": "Si daño/corrosión/desgaste y mediciones hacen inviable recuperación."
  },
  {
    "id": "REC-031",
    "recomendacion": "Fabricar cilindro nuevo",
    "familia": "Fabricación / reemplazo mayor",
    "objeto": "Cilindro / camisa",
    "criterio": "Alternativa cuando se determina que el cilindro existente no es recuperable."
  },
  {
    "id": "REC-032",
    "recomendacion": "Reutilizar componente, sujeto a aprobación",
    "familia": "Reutilización condicionada",
    "objeto": "Cualquier componente",
    "criterio": "Solo si inspección/medición cumple criterios y responsable técnico lo aprueba."
  },
  {
    "id": "REC-033",
    "recomendacion": "Registrar componente/accesorio faltante y solicitar definición del cliente",
    "familia": "Recepción / alcance",
    "objeto": "Componente recibido",
    "criterio": "Ante recepción incompleta o accesorio faltante."
  },
  {
    "id": "REC-034",
    "recomendacion": "Identificar y confirmar pieza/modelo correcto",
    "familia": "Identificación",
    "objeto": "Componente/accesorio",
    "criterio": "Ante pieza de otro modelo o identificación dudosa."
  },
  {
    "id": "REC-035",
    "recomendacion": "Documentar limitación y solicitar evaluación complementaria",
    "familia": "Inspección limitada",
    "objeto": "Componente no evaluable",
    "criterio": "Si no se pudo inspeccionar o medir; indicar causa y alcance pendiente."
  },
  {
    "id": "REC-036",
    "recomendacion": "Armado y prueba hidráulica",
    "familia": "Prueba funcional",
    "objeto": "Conjunto reparado",
    "criterio": "Solo después de trabajos aprobados y montaje completo."
  },
  {
    "id": "REC-037",
    "recomendacion": "Pintura y embalado",
    "familia": "Acabado / despacho",
    "objeto": "Conjunto",
    "criterio": "Al final del proceso y según alcance acordado."
  },
  {
    "id": "REC-038",
    "recomendacion": "Definir alternativa de reparación o reemplazo con responsable técnico",
    "familia": "Escalamiento técnico",
    "objeto": "Hallazgo estructural/dimensional severo",
    "criterio": "Cuando la evidencia no permite decidir con regla simple."
  }
];

export const REGLAS_MATRIZ: ReglaHallazgoRecomendacion[] = [
  {
    "idRegla": "MR-001",
    "idHallazgo": "DS-001",
    "contexto": "Rayaduras en superficie interna; profundidad/longitud por evaluar",
    "idRecomendacion": "REC-027",
    "prioridad": "Principal",
    "condicion": "Medir condición del diámetro y confirmar que el bruñido eliminaría el defecto sin exceder dimensiones permitidas."
  },
  {
    "idRegla": "MR-002",
    "idHallazgo": "DS-001",
    "contexto": "Rayaduras en superficie interna; profundidad/longitud por evaluar",
    "idRecomendacion": "REC-003",
    "prioridad": "Alternativa",
    "condicion": "Medir condición del diámetro y confirmar que el bruñido eliminaría el defecto sin exceder dimensiones permitidas."
  },
  {
    "idRegla": "MR-003",
    "idHallazgo": "DS-001",
    "contexto": "Rayaduras en superficie interna; profundidad/longitud por evaluar",
    "idRecomendacion": "REC-004",
    "prioridad": "Alternativa",
    "condicion": "Medir condición del diámetro y confirmar que el bruñido eliminaría el defecto sin exceder dimensiones permitidas."
  },
  {
    "idRegla": "MR-004",
    "idHallazgo": "DS-002",
    "contexto": "Rayaduras en cromado de vástago",
    "idRecomendacion": "REC-027",
    "prioridad": "Principal",
    "condicion": "Confirmar profundidad, rectitud, diámetro final y viabilidad de recuperación."
  },
  {
    "idRegla": "MR-005",
    "idHallazgo": "DS-002",
    "contexto": "Rayaduras en cromado de vástago",
    "idRecomendacion": "REC-005",
    "prioridad": "Alternativa",
    "condicion": "Confirmar profundidad, rectitud, diámetro final y viabilidad de recuperación."
  },
  {
    "idRegla": "MR-006",
    "idHallazgo": "DS-002",
    "contexto": "Rayaduras en cromado de vástago",
    "idRecomendacion": "REC-013",
    "prioridad": "Alternativa",
    "condicion": "Confirmar profundidad, rectitud, diámetro final y viabilidad de recuperación."
  },
  {
    "idRegla": "MR-007",
    "idHallazgo": "DS-003",
    "contexto": "Picaduras en cromado de vástago",
    "idRecomendacion": "REC-005",
    "prioridad": "Principal",
    "condicion": "Evaluar sustrato y extensión; reemplazo solo si recuperación no resulta aceptable."
  },
  {
    "idRegla": "MR-008",
    "idHallazgo": "DS-003",
    "contexto": "Picaduras en cromado de vástago",
    "idRecomendacion": "REC-013",
    "prioridad": "Alternativa",
    "condicion": "Evaluar sustrato y extensión; reemplazo solo si recuperación no resulta aceptable."
  },
  {
    "idRegla": "MR-009",
    "idHallazgo": "DS-004",
    "contexto": "Picaduras en superficie interna de camisa",
    "idRecomendacion": "REC-027",
    "prioridad": "Principal",
    "condicion": "Medir y evaluar si la superficie puede recuperarse dentro de especificación."
  },
  {
    "idRegla": "MR-010",
    "idHallazgo": "DS-004",
    "contexto": "Picaduras en superficie interna de camisa",
    "idRecomendacion": "REC-003",
    "prioridad": "Alternativa",
    "condicion": "Medir y evaluar si la superficie puede recuperarse dentro de especificación."
  },
  {
    "idRegla": "MR-011",
    "idHallazgo": "DS-004",
    "contexto": "Picaduras en superficie interna de camisa",
    "idRecomendacion": "REC-004",
    "prioridad": "Alternativa",
    "condicion": "Medir y evaluar si la superficie puede recuperarse dentro de especificación."
  },
  {
    "idRegla": "MR-012",
    "idHallazgo": "DS-004",
    "contexto": "Picaduras en superficie interna de camisa",
    "idRecomendacion": "REC-030",
    "prioridad": "Alternativa",
    "condicion": "Medir y evaluar si la superficie puede recuperarse dentro de especificación."
  },
  {
    "idRegla": "MR-013",
    "idHallazgo": "DS-005",
    "contexto": "Desgarros en superficie interna",
    "idRecomendacion": "REC-027",
    "prioridad": "Principal",
    "condicion": "Evaluar profundidad y geometría; no asumir que bruñido elimina el daño."
  },
  {
    "idRegla": "MR-014",
    "idHallazgo": "DS-005",
    "contexto": "Desgarros en superficie interna",
    "idRecomendacion": "REC-003",
    "prioridad": "Alternativa",
    "condicion": "Evaluar profundidad y geometría; no asumir que bruñido elimina el daño."
  },
  {
    "idRegla": "MR-015",
    "idHallazgo": "DS-005",
    "contexto": "Desgarros en superficie interna",
    "idRecomendacion": "REC-004",
    "prioridad": "Alternativa",
    "condicion": "Evaluar profundidad y geometría; no asumir que bruñido elimina el daño."
  },
  {
    "idRegla": "MR-016",
    "idHallazgo": "DS-006",
    "contexto": "Picaduras por golpes en longitud cromada de cuerpo intermedio",
    "idRecomendacion": "REC-005",
    "prioridad": "Principal",
    "condicion": "Inspeccionar daño del sustrato y dimensiones finales."
  },
  {
    "idRegla": "MR-017",
    "idHallazgo": "DS-006",
    "contexto": "Picaduras por golpes en longitud cromada de cuerpo intermedio",
    "idRecomendacion": "REC-012",
    "prioridad": "Alternativa",
    "condicion": "Inspeccionar daño del sustrato y dimensiones finales."
  },
  {
    "idRegla": "MR-018",
    "idHallazgo": "DS-007",
    "contexto": "Desgaste en cáncamo/ojo",
    "idRecomendacion": "REC-027",
    "prioridad": "Principal",
    "condicion": "Medir diámetro, ancho y condición del alojamiento."
  },
  {
    "idRegla": "MR-019",
    "idHallazgo": "DS-007",
    "contexto": "Desgaste en cáncamo/ojo",
    "idRecomendacion": "REC-011",
    "prioridad": "Alternativa",
    "condicion": "Medir diámetro, ancho y condición del alojamiento."
  },
  {
    "idRegla": "MR-020",
    "idHallazgo": "DS-007",
    "contexto": "Desgaste en cáncamo/ojo",
    "idRecomendacion": "REC-012",
    "prioridad": "Alternativa",
    "condicion": "Medir diámetro, ancho y condición del alojamiento."
  },
  {
    "idRegla": "MR-021",
    "idHallazgo": "DS-008",
    "contexto": "Desgaste de bocina",
    "idRecomendacion": "REC-027",
    "prioridad": "Principal",
    "condicion": "Confirmar medidas y si la bocina es pieza fabricada o suministrada."
  },
  {
    "idRegla": "MR-022",
    "idHallazgo": "DS-008",
    "contexto": "Desgaste de bocina",
    "idRecomendacion": "REC-026",
    "prioridad": "Alternativa",
    "condicion": "Confirmar medidas y si la bocina es pieza fabricada o suministrada."
  },
  {
    "idRegla": "MR-023",
    "idHallazgo": "DS-008",
    "contexto": "Desgaste de bocina",
    "idRecomendacion": "REC-010",
    "prioridad": "Alternativa",
    "condicion": "Confirmar medidas y si la bocina es pieza fabricada o suministrada."
  },
  {
    "idRegla": "MR-024",
    "idHallazgo": "DS-009",
    "contexto": "Desgarro en superficie de contacto de bocina",
    "idRecomendacion": "REC-026",
    "prioridad": "Principal",
    "condicion": "Confirmar condición dimensional y ajuste."
  },
  {
    "idRegla": "MR-025",
    "idHallazgo": "DS-009",
    "contexto": "Desgarro en superficie de contacto de bocina",
    "idRecomendacion": "REC-010",
    "prioridad": "Alternativa",
    "condicion": "Confirmar condición dimensional y ajuste."
  },
  {
    "idRegla": "MR-026",
    "idHallazgo": "DS-012",
    "contexto": "Soporte de cañería deformado por golpe",
    "idRecomendacion": "REC-022",
    "prioridad": "Principal",
    "condicion": "Elegir recuperación o reemplazo tras revisar geometría y fijación."
  },
  {
    "idRegla": "MR-027",
    "idHallazgo": "DS-012",
    "contexto": "Soporte de cañería deformado por golpe",
    "idRecomendacion": "REC-021",
    "prioridad": "Alternativa",
    "condicion": "Elegir recuperación o reemplazo tras revisar geometría y fijación."
  },
  {
    "idRegla": "MR-028",
    "idHallazgo": "DS-013",
    "contexto": "Desgaste superficial interno sin tipo más específico",
    "idRecomendacion": "REC-027",
    "prioridad": "Condicional",
    "condicion": "Usar solo si no corresponde clasificar como rayadura, picadura o desgarro."
  },
  {
    "idRegla": "MR-029",
    "idHallazgo": "DS-013",
    "contexto": "Desgaste superficial interno sin tipo más específico",
    "idRecomendacion": "REC-003",
    "prioridad": "Alternativa",
    "condicion": "Usar solo si no corresponde clasificar como rayadura, picadura o desgarro."
  },
  {
    "idRegla": "MR-030",
    "idHallazgo": "DS-013",
    "contexto": "Desgaste superficial interno sin tipo más específico",
    "idRecomendacion": "REC-004",
    "prioridad": "Alternativa",
    "condicion": "Usar solo si no corresponde clasificar como rayadura, picadura o desgarro."
  },
  {
    "idRegla": "MR-031",
    "idHallazgo": "CO-001",
    "contexto": "Corrosión interna en camisa",
    "idRecomendacion": "REC-001",
    "prioridad": "Principal",
    "condicion": "Evaluar profundidad, área y dimensiones; no recomendar recuperación sin medición."
  },
  {
    "idRegla": "MR-032",
    "idHallazgo": "CO-001",
    "contexto": "Corrosión interna en camisa",
    "idRecomendacion": "REC-027",
    "prioridad": "Alternativa",
    "condicion": "Evaluar profundidad, área y dimensiones; no recomendar recuperación sin medición."
  },
  {
    "idRegla": "MR-033",
    "idHallazgo": "CO-001",
    "contexto": "Corrosión interna en camisa",
    "idRecomendacion": "REC-003",
    "prioridad": "Alternativa",
    "condicion": "Evaluar profundidad, área y dimensiones; no recomendar recuperación sin medición."
  },
  {
    "idRegla": "MR-034",
    "idHallazgo": "CO-001",
    "contexto": "Corrosión interna en camisa",
    "idRecomendacion": "REC-004",
    "prioridad": "Alternativa",
    "condicion": "Evaluar profundidad, área y dimensiones; no recomendar recuperación sin medición."
  },
  {
    "idRegla": "MR-035",
    "idHallazgo": "CO-001",
    "contexto": "Corrosión interna en camisa",
    "idRecomendacion": "REC-030",
    "prioridad": "Alternativa",
    "condicion": "Evaluar profundidad, área y dimensiones; no recomendar recuperación sin medición."
  },
  {
    "idRegla": "MR-036",
    "idHallazgo": "CO-002",
    "contexto": "Corrosión externa del cilindro",
    "idRecomendacion": "REC-001",
    "prioridad": "Condicional",
    "condicion": "Determinar si afecta integridad o es superficial; decisión técnica."
  },
  {
    "idRegla": "MR-037",
    "idHallazgo": "CO-002",
    "contexto": "Corrosión externa del cilindro",
    "idRecomendacion": "REC-030",
    "prioridad": "Alternativa",
    "condicion": "Determinar si afecta integridad o es superficial; decisión técnica."
  },
  {
    "idRegla": "MR-038",
    "idHallazgo": "CO-003",
    "contexto": "Corrosión en cromado de vástago",
    "idRecomendacion": "REC-005",
    "prioridad": "Principal",
    "condicion": "Inspeccionar cromado/sustrato y verificar rectitud y medidas."
  },
  {
    "idRegla": "MR-039",
    "idHallazgo": "CO-003",
    "contexto": "Corrosión en cromado de vástago",
    "idRecomendacion": "REC-013",
    "prioridad": "Alternativa",
    "condicion": "Inspeccionar cromado/sustrato y verificar rectitud y medidas."
  },
  {
    "idRegla": "MR-040",
    "idHallazgo": "CO-004",
    "contexto": "Corrosión en canal de sello",
    "idRecomendacion": "REC-019",
    "prioridad": "Principal",
    "condicion": "Medir geometría y evaluar si el canal es recuperable."
  },
  {
    "idRegla": "MR-041",
    "idHallazgo": "CO-004",
    "contexto": "Corrosión en canal de sello",
    "idRecomendacion": "REC-009",
    "prioridad": "Alternativa",
    "condicion": "Medir geometría y evaluar si el canal es recuperable."
  },
  {
    "idRegla": "MR-042",
    "idHallazgo": "CO-005",
    "contexto": "Corrosión en cara de toma",
    "idRecomendacion": "REC-007",
    "prioridad": "Principal",
    "condicion": "Verificar estado de sellado, planitud y dimensiones."
  },
  {
    "idRegla": "MR-043",
    "idHallazgo": "CO-005",
    "contexto": "Corrosión en cara de toma",
    "idRecomendacion": "REC-023",
    "prioridad": "Alternativa",
    "condicion": "Verificar estado de sellado, planitud y dimensiones."
  },
  {
    "idRegla": "MR-044",
    "idHallazgo": "CO-006",
    "contexto": "Corrosión en rosca",
    "idRecomendacion": "REC-001",
    "prioridad": "Condicional",
    "condicion": "Verificar perfil funcional de rosca; REC-024 aplica solo si es accesorio/conexión."
  },
  {
    "idRegla": "MR-045",
    "idHallazgo": "CO-006",
    "contexto": "Corrosión en rosca",
    "idRecomendacion": "REC-027",
    "prioridad": "Alternativa",
    "condicion": "Verificar perfil funcional de rosca; REC-024 aplica solo si es accesorio/conexión."
  },
  {
    "idRegla": "MR-046",
    "idHallazgo": "CO-006",
    "contexto": "Corrosión en rosca",
    "idRecomendacion": "REC-024",
    "prioridad": "Alternativa",
    "condicion": "Verificar perfil funcional de rosca; REC-024 aplica solo si es accesorio/conexión."
  },
  {
    "idRegla": "MR-047",
    "idHallazgo": "CO-007",
    "contexto": "Oxidación localizada",
    "idRecomendacion": "REC-001",
    "prioridad": "Condicional",
    "condicion": "Normalizar como corrosión superficial si ese es el término aprobado por HPI."
  },
  {
    "idRegla": "MR-048",
    "idHallazgo": "CO-007",
    "contexto": "Oxidación localizada",
    "idRecomendacion": "REC-027",
    "prioridad": "Alternativa",
    "condicion": "Normalizar como corrosión superficial si ese es el término aprobado por HPI."
  },
  {
    "idRegla": "MR-049",
    "idHallazgo": "DM-001",
    "contexto": "Ovalidad/ovoidado en diámetro interior de camisa",
    "idRecomendacion": "REC-027",
    "prioridad": "Principal",
    "condicion": "Comparar mediciones con nominal/tolerancia aplicable y evaluar recuperación."
  },
  {
    "idRegla": "MR-050",
    "idHallazgo": "DM-001",
    "contexto": "Ovalidad/ovoidado en diámetro interior de camisa",
    "idRecomendacion": "REC-028",
    "prioridad": "Alternativa",
    "condicion": "Comparar mediciones con nominal/tolerancia aplicable y evaluar recuperación."
  },
  {
    "idRegla": "MR-051",
    "idHallazgo": "DM-001",
    "contexto": "Ovalidad/ovoidado en diámetro interior de camisa",
    "idRecomendacion": "REC-003",
    "prioridad": "Alternativa",
    "condicion": "Comparar mediciones con nominal/tolerancia aplicable y evaluar recuperación."
  },
  {
    "idRegla": "MR-052",
    "idHallazgo": "DM-001",
    "contexto": "Ovalidad/ovoidado en diámetro interior de camisa",
    "idRecomendacion": "REC-004",
    "prioridad": "Alternativa",
    "condicion": "Comparar mediciones con nominal/tolerancia aplicable y evaluar recuperación."
  },
  {
    "idRegla": "MR-053",
    "idHallazgo": "DM-002",
    "contexto": "Conicidad en diámetro interior",
    "idRecomendacion": "REC-027",
    "prioridad": "Principal",
    "condicion": "Medir en posiciones definidas y comparar con especificación."
  },
  {
    "idRegla": "MR-054",
    "idHallazgo": "DM-002",
    "contexto": "Conicidad en diámetro interior",
    "idRecomendacion": "REC-028",
    "prioridad": "Alternativa",
    "condicion": "Medir en posiciones definidas y comparar con especificación."
  },
  {
    "idRegla": "MR-055",
    "idHallazgo": "DM-002",
    "contexto": "Conicidad en diámetro interior",
    "idRecomendacion": "REC-003",
    "prioridad": "Alternativa",
    "condicion": "Medir en posiciones definidas y comparar con especificación."
  },
  {
    "idRegla": "MR-056",
    "idHallazgo": "DM-002",
    "contexto": "Conicidad en diámetro interior",
    "idRecomendacion": "REC-004",
    "prioridad": "Alternativa",
    "condicion": "Medir en posiciones definidas y comparar con especificación."
  },
  {
    "idRegla": "MR-057",
    "idHallazgo": "DM-003",
    "contexto": "Flexión del vástago",
    "idRecomendacion": "REC-029",
    "prioridad": "Principal",
    "condicion": "Confirmar desviación con método definido; decidir recuperación/reemplazo."
  },
  {
    "idRegla": "MR-058",
    "idHallazgo": "DM-003",
    "contexto": "Flexión del vástago",
    "idRecomendacion": "REC-013",
    "prioridad": "Alternativa",
    "condicion": "Confirmar desviación con método definido; decidir recuperación/reemplazo."
  },
  {
    "idRegla": "MR-059",
    "idHallazgo": "DM-003",
    "contexto": "Flexión del vástago",
    "idRecomendacion": "REC-014",
    "prioridad": "Alternativa",
    "condicion": "Confirmar desviación con método definido; decidir recuperación/reemplazo."
  },
  {
    "idRegla": "MR-060",
    "idHallazgo": "DM-004",
    "contexto": "Alojamiento de rótula de camisa fuera de medida",
    "idRecomendacion": "REC-027",
    "prioridad": "Principal",
    "condicion": "Registrar diámetro y tolerancia de referencia."
  },
  {
    "idRegla": "MR-061",
    "idHallazgo": "DM-004",
    "contexto": "Alojamiento de rótula de camisa fuera de medida",
    "idRecomendacion": "REC-011",
    "prioridad": "Alternativa",
    "condicion": "Registrar diámetro y tolerancia de referencia."
  },
  {
    "idRegla": "MR-062",
    "idHallazgo": "DM-004",
    "contexto": "Alojamiento de rótula de camisa fuera de medida",
    "idRecomendacion": "REC-012",
    "prioridad": "Alternativa",
    "condicion": "Registrar diámetro y tolerancia de referencia."
  },
  {
    "idRegla": "MR-063",
    "idHallazgo": "DM-005",
    "contexto": "Alojamiento de rótula de vástago fuera de medida",
    "idRecomendacion": "REC-027",
    "prioridad": "Principal",
    "condicion": "Registrar diámetro y tolerancia de referencia."
  },
  {
    "idRegla": "MR-064",
    "idHallazgo": "DM-005",
    "contexto": "Alojamiento de rótula de vástago fuera de medida",
    "idRecomendacion": "REC-011",
    "prioridad": "Alternativa",
    "condicion": "Registrar diámetro y tolerancia de referencia."
  },
  {
    "idRegla": "MR-065",
    "idHallazgo": "DM-005",
    "contexto": "Alojamiento de rótula de vástago fuera de medida",
    "idRecomendacion": "REC-012",
    "prioridad": "Alternativa",
    "condicion": "Registrar diámetro y tolerancia de referencia."
  },
  {
    "idRegla": "MR-066",
    "idHallazgo": "DM-006",
    "contexto": "Alojamiento de bocina fuera de medida",
    "idRecomendacion": "REC-027",
    "prioridad": "Principal",
    "condicion": "Confirmar ajuste y material/medida final."
  },
  {
    "idRegla": "MR-067",
    "idHallazgo": "DM-006",
    "contexto": "Alojamiento de bocina fuera de medida",
    "idRecomendacion": "REC-011",
    "prioridad": "Alternativa",
    "condicion": "Confirmar ajuste y material/medida final."
  },
  {
    "idRegla": "MR-068",
    "idHallazgo": "DM-006",
    "contexto": "Alojamiento de bocina fuera de medida",
    "idRecomendacion": "REC-012",
    "prioridad": "Alternativa",
    "condicion": "Confirmar ajuste y material/medida final."
  },
  {
    "idRegla": "MR-069",
    "idHallazgo": "DM-007",
    "contexto": "Dimensión funcional fuera de tolerancia",
    "idRecomendacion": "REC-027",
    "prioridad": "Principal",
    "condicion": "Indicar cuál dimensión, valor medido, nominal y tolerancia."
  },
  {
    "idRegla": "MR-070",
    "idHallazgo": "DM-007",
    "contexto": "Dimensión funcional fuera de tolerancia",
    "idRecomendacion": "REC-011",
    "prioridad": "Alternativa",
    "condicion": "Indicar cuál dimensión, valor medido, nominal y tolerancia."
  },
  {
    "idRegla": "MR-071",
    "idHallazgo": "DM-007",
    "contexto": "Dimensión funcional fuera de tolerancia",
    "idRecomendacion": "REC-012",
    "prioridad": "Alternativa",
    "condicion": "Indicar cuál dimensión, valor medido, nominal y tolerancia."
  },
  {
    "idRegla": "MR-072",
    "idHallazgo": "DM-008",
    "contexto": "Fuera de medida sin tolerancia explícita disponible",
    "idRecomendacion": "REC-027",
    "prioridad": "Condicional",
    "condicion": "No generar reparación específica hasta identificar referencia de aceptación."
  },
  {
    "idRegla": "MR-073",
    "idHallazgo": "DM-008",
    "contexto": "Fuera de medida sin tolerancia explícita disponible",
    "idRecomendacion": "REC-038",
    "prioridad": "Alternativa",
    "condicion": "No generar reparación específica hasta identificar referencia de aceptación."
  },
  {
    "idRegla": "MR-074",
    "idHallazgo": "DM-009",
    "contexto": "Juego excesivo en rótula/unión articulada",
    "idRecomendacion": "REC-025",
    "prioridad": "Principal",
    "condicion": "Confirmar juego con criterio técnico y condición de alojamiento."
  },
  {
    "idRegla": "MR-075",
    "idHallazgo": "DM-009",
    "contexto": "Juego excesivo en rótula/unión articulada",
    "idRecomendacion": "REC-027",
    "prioridad": "Alternativa",
    "condicion": "Confirmar juego con criterio técnico y condición de alojamiento."
  },
  {
    "idRegla": "MR-076",
    "idHallazgo": "DM-010",
    "contexto": "Holgura excesiva entre piezas",
    "idRecomendacion": "REC-027",
    "prioridad": "Condicional",
    "condicion": "Diferenciar holgura de ajuste de juego de articulación."
  },
  {
    "idRegla": "MR-077",
    "idHallazgo": "DM-010",
    "contexto": "Holgura excesiva entre piezas",
    "idRecomendacion": "REC-038",
    "prioridad": "Alternativa",
    "condicion": "Diferenciar holgura de ajuste de juego de articulación."
  },
  {
    "idRegla": "MR-078",
    "idHallazgo": "DM-012",
    "contexto": "Ovalidad de bocina",
    "idRecomendacion": "REC-027",
    "prioridad": "Principal",
    "condicion": "Medir en ejes/puntos definidos y revisar ajuste."
  },
  {
    "idRegla": "MR-079",
    "idHallazgo": "DM-012",
    "contexto": "Ovalidad de bocina",
    "idRecomendacion": "REC-028",
    "prioridad": "Alternativa",
    "condicion": "Medir en ejes/puntos definidos y revisar ajuste."
  },
  {
    "idRegla": "MR-080",
    "idHallazgo": "DM-012",
    "contexto": "Ovalidad de bocina",
    "idRecomendacion": "REC-026",
    "prioridad": "Alternativa",
    "condicion": "Medir en ejes/puntos definidos y revisar ajuste."
  },
  {
    "idRegla": "MR-081",
    "idHallazgo": "DM-012",
    "contexto": "Ovalidad de bocina",
    "idRecomendacion": "REC-010",
    "prioridad": "Alternativa",
    "condicion": "Medir en ejes/puntos definidos y revisar ajuste."
  },
  {
    "idRegla": "MR-082",
    "idHallazgo": "IE-001",
    "contexto": "Rotura de vástago próxima a espiga",
    "idRecomendacion": "REC-015",
    "prioridad": "Principal",
    "condicion": "Escalar a evaluación técnica; no sugerir reutilización."
  },
  {
    "idRegla": "MR-083",
    "idHallazgo": "IE-001",
    "contexto": "Rotura de vástago próxima a espiga",
    "idRecomendacion": "REC-013",
    "prioridad": "Alternativa",
    "condicion": "Escalar a evaluación técnica; no sugerir reutilización."
  },
  {
    "idRegla": "MR-084",
    "idHallazgo": "IE-001",
    "contexto": "Rotura de vástago próxima a espiga",
    "idRecomendacion": "REC-016",
    "prioridad": "Alternativa",
    "condicion": "Escalar a evaluación técnica; no sugerir reutilización."
  },
  {
    "idRegla": "MR-085",
    "idHallazgo": "IE-002",
    "contexto": "Rotura de cáncamo",
    "idRecomendacion": "REC-015",
    "prioridad": "Principal",
    "condicion": "Escalar y evaluar el componente/unión; no concluir aptitud de servicio."
  },
  {
    "idRegla": "MR-086",
    "idHallazgo": "IE-002",
    "contexto": "Rotura de cáncamo",
    "idRecomendacion": "REC-016",
    "prioridad": "Alternativa",
    "condicion": "Escalar y evaluar el componente/unión; no concluir aptitud de servicio."
  },
  {
    "idRegla": "MR-087",
    "idHallazgo": "IE-003",
    "contexto": "Fisura en anillo porta sello",
    "idRecomendacion": "REC-016",
    "prioridad": "Principal",
    "condicion": "Confirmar extensión y criterio de rechazo."
  },
  {
    "idRegla": "MR-088",
    "idHallazgo": "IE-003",
    "contexto": "Fisura en anillo porta sello",
    "idRecomendacion": "REC-015",
    "prioridad": "Alternativa",
    "condicion": "Confirmar extensión y criterio de rechazo."
  },
  {
    "idRegla": "MR-089",
    "idHallazgo": "IE-004",
    "contexto": "Desgarro severo con flexión en cuerpo intermedio",
    "idRecomendacion": "REC-016",
    "prioridad": "Principal",
    "condicion": "Revisión técnica prioritaria; no automatizar una recuperación."
  },
  {
    "idRegla": "MR-090",
    "idHallazgo": "IE-004",
    "contexto": "Desgarro severo con flexión en cuerpo intermedio",
    "idRecomendacion": "REC-012",
    "prioridad": "Alternativa",
    "condicion": "Revisión técnica prioritaria; no automatizar una recuperación."
  },
  {
    "idRegla": "MR-091",
    "idHallazgo": "IE-004",
    "contexto": "Desgarro severo con flexión en cuerpo intermedio",
    "idRecomendacion": "REC-038",
    "prioridad": "Alternativa",
    "condicion": "Revisión técnica prioritaria; no automatizar una recuperación."
  },
  {
    "idRegla": "MR-092",
    "idHallazgo": "IE-005",
    "contexto": "Fractura/rotura en componente",
    "idRecomendacion": "REC-015",
    "prioridad": "Principal",
    "condicion": "Requiere identificación precisa del componente y aprobación técnica."
  },
  {
    "idRegla": "MR-093",
    "idHallazgo": "IE-005",
    "contexto": "Fractura/rotura en componente",
    "idRecomendacion": "REC-016",
    "prioridad": "Alternativa",
    "condicion": "Requiere identificación precisa del componente y aprobación técnica."
  },
  {
    "idRegla": "MR-094",
    "idHallazgo": "IE-006",
    "contexto": "Componente no evaluable",
    "idRecomendacion": "REC-035",
    "prioridad": "Principal",
    "condicion": "Registrar motivo y no inferir condición."
  },
  {
    "idRegla": "MR-095",
    "idHallazgo": "RM-001",
    "contexto": "Rosca de espiga deformada",
    "idRecomendacion": "REC-027",
    "prioridad": "Condicional",
    "condicion": "Evaluar perfil y dimensiones; mecanizado solo con criterio aprobado."
  },
  {
    "idRegla": "MR-096",
    "idHallazgo": "RM-001",
    "contexto": "Rosca de espiga deformada",
    "idRecomendacion": "REC-006",
    "prioridad": "Alternativa",
    "condicion": "Evaluar perfil y dimensiones; mecanizado solo con criterio aprobado."
  },
  {
    "idRegla": "MR-097",
    "idHallazgo": "RM-001",
    "contexto": "Rosca de espiga deformada",
    "idRecomendacion": "REC-013",
    "prioridad": "Alternativa",
    "condicion": "Evaluar perfil y dimensiones; mecanizado solo con criterio aprobado."
  },
  {
    "idRegla": "MR-098",
    "idHallazgo": "RM-002",
    "contexto": "Rosca deteriorada",
    "idRecomendacion": "REC-027",
    "prioridad": "Condicional",
    "condicion": "Especificar rosca externa/interna y daño."
  },
  {
    "idRegla": "MR-099",
    "idHallazgo": "RM-002",
    "contexto": "Rosca deteriorada",
    "idRecomendacion": "REC-006",
    "prioridad": "Alternativa",
    "condicion": "Especificar rosca externa/interna y daño."
  },
  {
    "idRegla": "MR-100",
    "idHallazgo": "RM-002",
    "contexto": "Rosca deteriorada",
    "idRecomendacion": "REC-038",
    "prioridad": "Alternativa",
    "condicion": "Especificar rosca externa/interna y daño."
  },
  {
    "idRegla": "MR-101",
    "idHallazgo": "RM-003",
    "contexto": "Agujero roscado deteriorado",
    "idRecomendacion": "REC-027",
    "prioridad": "Condicional",
    "condicion": "Confirmar dimensión, paso y reparación aprobada."
  },
  {
    "idRegla": "MR-102",
    "idHallazgo": "RM-003",
    "contexto": "Agujero roscado deteriorado",
    "idRecomendacion": "REC-006",
    "prioridad": "Alternativa",
    "condicion": "Confirmar dimensión, paso y reparación aprobada."
  },
  {
    "idRegla": "MR-103",
    "idHallazgo": "RM-003",
    "contexto": "Agujero roscado deteriorado",
    "idRecomendacion": "REC-038",
    "prioridad": "Alternativa",
    "condicion": "Confirmar dimensión, paso y reparación aprobada."
  },
  {
    "idRegla": "MR-104",
    "idHallazgo": "RM-004",
    "contexto": "Canal de sello deteriorado",
    "idRecomendacion": "REC-019",
    "prioridad": "Principal",
    "condicion": "Separar daño superficial de incumplimiento dimensional."
  },
  {
    "idRegla": "MR-105",
    "idHallazgo": "RM-004",
    "contexto": "Canal de sello deteriorado",
    "idRecomendacion": "REC-027",
    "prioridad": "Alternativa",
    "condicion": "Separar daño superficial de incumplimiento dimensional."
  },
  {
    "idRegla": "MR-106",
    "idHallazgo": "RM-004",
    "contexto": "Canal de sello deteriorado",
    "idRecomendacion": "REC-009",
    "prioridad": "Alternativa",
    "condicion": "Separar daño superficial de incumplimiento dimensional."
  },
  {
    "idRegla": "MR-107",
    "idHallazgo": "RM-005",
    "contexto": "Cara de apoyo dañada",
    "idRecomendacion": "REC-006",
    "prioridad": "Condicional",
    "condicion": "Confirmar función de la cara y material disponible."
  },
  {
    "idRegla": "MR-108",
    "idHallazgo": "RM-005",
    "contexto": "Cara de apoyo dañada",
    "idRecomendacion": "REC-007",
    "prioridad": "Alternativa",
    "condicion": "Confirmar función de la cara y material disponible."
  },
  {
    "idRegla": "MR-109",
    "idHallazgo": "RM-005",
    "contexto": "Cara de apoyo dañada",
    "idRecomendacion": "REC-027",
    "prioridad": "Alternativa",
    "condicion": "Confirmar función de la cara y material disponible."
  },
  {
    "idRegla": "MR-110",
    "idHallazgo": "RM-006",
    "contexto": "Alojamiento desgastado",
    "idRecomendacion": "REC-027",
    "prioridad": "Principal",
    "condicion": "Identificar si es alojamiento de bocina o rótula y medir."
  },
  {
    "idRegla": "MR-111",
    "idHallazgo": "RM-006",
    "contexto": "Alojamiento desgastado",
    "idRecomendacion": "REC-011",
    "prioridad": "Alternativa",
    "condicion": "Identificar si es alojamiento de bocina o rótula y medir."
  },
  {
    "idRegla": "MR-112",
    "idHallazgo": "RM-006",
    "contexto": "Alojamiento desgastado",
    "idRecomendacion": "REC-012",
    "prioridad": "Alternativa",
    "condicion": "Identificar si es alojamiento de bocina o rótula y medir."
  },
  {
    "idRegla": "MR-113",
    "idHallazgo": "EL-001",
    "contexto": "Rótula desgastada",
    "idRecomendacion": "REC-025",
    "prioridad": "Principal",
    "condicion": "Verificar referencia y ajuste."
  },
  {
    "idRegla": "MR-114",
    "idHallazgo": "EL-001",
    "contexto": "Rótula desgastada",
    "idRecomendacion": "REC-027",
    "prioridad": "Alternativa",
    "condicion": "Verificar referencia y ajuste."
  },
  {
    "idRegla": "MR-115",
    "idHallazgo": "EL-002",
    "contexto": "Rótula con juego",
    "idRecomendacion": "REC-025",
    "prioridad": "Principal",
    "condicion": "Confirmar juego y estado del alojamiento antes de decidir."
  },
  {
    "idRegla": "MR-116",
    "idHallazgo": "EL-002",
    "contexto": "Rótula con juego",
    "idRecomendacion": "REC-027",
    "prioridad": "Alternativa",
    "condicion": "Confirmar juego y estado del alojamiento antes de decidir."
  },
  {
    "idRegla": "MR-117",
    "idHallazgo": "EL-003",
    "contexto": "Bocina desgastada",
    "idRecomendacion": "REC-026",
    "prioridad": "Principal",
    "condicion": "Evitar duplicar el mismo defecto si la bocina ya tiene ficha propia."
  },
  {
    "idRegla": "MR-118",
    "idHallazgo": "EL-003",
    "contexto": "Bocina desgastada",
    "idRecomendacion": "REC-010",
    "prioridad": "Alternativa",
    "condicion": "Evitar duplicar el mismo defecto si la bocina ya tiene ficha propia."
  },
  {
    "idRegla": "MR-119",
    "idHallazgo": "EL-003",
    "contexto": "Bocina desgastada",
    "idRecomendacion": "REC-027",
    "prioridad": "Alternativa",
    "condicion": "Evitar duplicar el mismo defecto si la bocina ya tiene ficha propia."
  },
  {
    "idRegla": "MR-120",
    "idHallazgo": "EL-004",
    "contexto": "Cañería dañada",
    "idRecomendacion": "REC-024",
    "prioridad": "Principal",
    "condicion": "Confirmar daño, conexión y compatibilidad de repuesto."
  },
  {
    "idRegla": "MR-121",
    "idHallazgo": "EL-005",
    "contexto": "Toma corroída",
    "idRecomendacion": "REC-023",
    "prioridad": "Condicional",
    "condicion": "Evaluar cara de sellado y rosca; decidir recuperación/reemplazo."
  },
  {
    "idRegla": "MR-122",
    "idHallazgo": "EL-005",
    "contexto": "Toma corroída",
    "idRecomendacion": "REC-024",
    "prioridad": "Alternativa",
    "condicion": "Evaluar cara de sellado y rosca; decidir recuperación/reemplazo."
  },
  {
    "idRegla": "MR-123",
    "idHallazgo": "EL-006",
    "contexto": "Soporte de cañería deformado",
    "idRecomendacion": "REC-022",
    "prioridad": "Principal",
    "condicion": "Evaluar geometría y función."
  },
  {
    "idRegla": "MR-124",
    "idHallazgo": "EL-006",
    "contexto": "Soporte de cañería deformado",
    "idRecomendacion": "REC-021",
    "prioridad": "Alternativa",
    "condicion": "Evaluar geometría y función."
  },
  {
    "idRegla": "MR-125",
    "idHallazgo": "EL-007",
    "contexto": "Perno deteriorado",
    "idRecomendacion": "REC-020",
    "prioridad": "Principal",
    "condicion": "Verificar tipo, grado y dimensiones antes de suministro."
  },
  {
    "idRegla": "MR-126",
    "idHallazgo": "EL-008",
    "contexto": "Tapón deteriorado",
    "idRecomendacion": "REC-024",
    "prioridad": "Principal",
    "condicion": "Confirmar tipo de rosca y cara de sellado."
  },
  {
    "idRegla": "MR-127",
    "idHallazgo": "EL-008",
    "contexto": "Tapón deteriorado",
    "idRecomendacion": "REC-027",
    "prioridad": "Alternativa",
    "condicion": "Confirmar tipo de rosca y cara de sellado."
  },
  {
    "idRegla": "MR-128",
    "idHallazgo": "SE-001",
    "contexto": "Sellos desgastados",
    "idRecomendacion": "REC-017",
    "prioridad": "Principal",
    "condicion": "Verificar kit/número de parte correcto."
  },
  {
    "idRegla": "MR-129",
    "idHallazgo": "SE-002",
    "contexto": "Limpiador desgastado",
    "idRecomendacion": "REC-018",
    "prioridad": "Principal",
    "condicion": "Confirmar si el limpiador se suministra individualmente o dentro del kit."
  },
  {
    "idRegla": "MR-130",
    "idHallazgo": "SE-002",
    "contexto": "Limpiador desgastado",
    "idRecomendacion": "REC-017",
    "prioridad": "Alternativa",
    "condicion": "Confirmar si el limpiador se suministra individualmente o dentro del kit."
  },
  {
    "idRegla": "MR-131",
    "idHallazgo": "SE-003",
    "contexto": "Alojamiento de sello fuera de tolerancia",
    "idRecomendacion": "REC-027",
    "prioridad": "Principal",
    "condicion": "Medir contra tolerancia y evaluar proceso aprobado."
  },
  {
    "idRegla": "MR-132",
    "idHallazgo": "SE-003",
    "contexto": "Alojamiento de sello fuera de tolerancia",
    "idRecomendacion": "REC-019",
    "prioridad": "Alternativa",
    "condicion": "Medir contra tolerancia y evaluar proceso aprobado."
  },
  {
    "idRegla": "MR-133",
    "idHallazgo": "SE-003",
    "contexto": "Alojamiento de sello fuera de tolerancia",
    "idRecomendacion": "REC-009",
    "prioridad": "Alternativa",
    "condicion": "Medir contra tolerancia y evaluar proceso aprobado."
  },
  {
    "idRegla": "MR-134",
    "idHallazgo": "SE-004",
    "contexto": "Elemento sellante deteriorado",
    "idRecomendacion": "REC-017",
    "prioridad": "Condicional",
    "condicion": "Seleccionar según tipo de elemento; no asumir que todos son sellos del kit."
  },
  {
    "idRegla": "MR-135",
    "idHallazgo": "SE-004",
    "contexto": "Elemento sellante deteriorado",
    "idRecomendacion": "REC-018",
    "prioridad": "Alternativa",
    "condicion": "Seleccionar según tipo de elemento; no asumir que todos son sellos del kit."
  },
  {
    "idRegla": "MR-136",
    "idHallazgo": "ES-003",
    "contexto": "Posible reutilización de componente",
    "idRecomendacion": "REC-032",
    "prioridad": "Condicional",
    "condicion": "Solo después de inspección/medición y aprobación explícita."
  },
  {
    "idRegla": "MR-137",
    "idHallazgo": "RC-001",
    "contexto": "Componente recibido incompleto",
    "idRecomendacion": "REC-033",
    "prioridad": "Principal",
    "condicion": "Documentar faltantes y aclarar alcance con cliente."
  },
  {
    "idRegla": "MR-138",
    "idHallazgo": "RC-002",
    "contexto": "Accesorio faltante al ingreso",
    "idRecomendacion": "REC-033",
    "prioridad": "Principal",
    "condicion": "Registrar el accesorio faltante y definir suministro/responsabilidad."
  },
  {
    "idRegla": "MR-139",
    "idHallazgo": "RC-003",
    "contexto": "Componente roto al ingreso",
    "idRecomendacion": "REC-016",
    "prioridad": "Condicional",
    "condicion": "Registrar condición de recepción separada del hallazgo encontrado durante evaluación."
  },
  {
    "idRegla": "MR-140",
    "idHallazgo": "RC-003",
    "contexto": "Componente roto al ingreso",
    "idRecomendacion": "REC-015",
    "prioridad": "Alternativa",
    "condicion": "Registrar condición de recepción separada del hallazgo encontrado durante evaluación."
  },
  {
    "idRegla": "MR-141",
    "idHallazgo": "RC-005",
    "contexto": "Pieza de otro modelo",
    "idRecomendacion": "REC-034",
    "prioridad": "Principal",
    "condicion": "Confirmar identificación antes de recomendar mecanizado o suministro."
  },
  {
    "idRegla": "MR-142",
    "idHallazgo": "OT-001",
    "contexto": "Hallazgo no catalogado",
    "idRecomendacion": "REC-038",
    "prioridad": "Principal",
    "condicion": "No clasificar automáticamente; conservar texto original y derivar a revisión del catálogo."
  }
];
