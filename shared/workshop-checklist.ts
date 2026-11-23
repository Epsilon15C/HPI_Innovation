/**
 * Matriz de Evaluación de Taller para Componentes Hidráulicos (HPI)
 * Fichas de taller estandarizadas para inspección rápida (Cilindro / Camisa y Vástago)
 */

export interface ChecklistOption {
  value: string;
  label: string;
  obsText?: string;
  recText?: string;
}

export interface ChecklistRowConfig {
  id: string;
  label: string;
  resultadoOptions: ChecklistOption[];
  recomendacionPrefix: string;
  recomendacionOptions: ChecklistOption[];
  hasQuantity?: boolean;
}

export interface WorkshopItemValue {
  resultado?: string;
  recomendacion?: string;
  cantidad?: number;
}

export interface WorkshopEvaluationState {
  items: Record<string, WorkshopItemValue>;
  fabricarCamisa?: "tubo_microbrunido" | "barra_perforada" | "";
  fabricarVastago?: "barra_cromada" | "barra_perforada" | "tubo_cromado" | "";
  fabricarTapa?: "segun_muestra" | "";
  fabricarTapaPosterior?: "segun_muestra" | "";
  fabricarPiston?: "segun_muestra" | "";
  fabricarBrida?: "segun_muestra" | "";
  fabricarSobreTapa?: "segun_muestra" | "";
  fabricarCuerpoIntermedio?: "tubo_cromado" | "barra_perforada" | "";
  fabricar?: string;
}

/* =========================================================================
 * 1. CONFIGURACIÓN PARA CILINDRO / CAMISA
 * ========================================================================= */
export const CAMISA_CHECKLIST_CONFIG: ChecklistRowConfig[] = [
  {
    id: "sup_brunida",
    label: "Sup. bruñida (rayaduras)",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "leves",
        label: "Leves",
        obsText: "Superficie bruñida presenta rayaduras leves.",
      },
      {
        value: "moderadas",
        label: "Moderadas",
        obsText: "Superficie bruñida presenta rayaduras moderadas.",
      },
      {
        value: "profundas",
        label: "Profundas",
        obsText: "Superficie bruñida presenta rayaduras profundas.",
      },
      {
        value: "desgarros",
        label: "Desgarros",
        obsText: "Superficie bruñida presenta desgarros severos de material.",
      },
    ],
    recomendacionPrefix: "Bruñido:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "minimo",
        label: "Mínimo",
        recText: "Realizar bruñido mínimo en diámetro interior de camisa.",
      },
      {
        value: "regular",
        label: "Regular",
        recText:
          "Realizar bruñido regular en diámetro interior de camisa para eliminar rayas superficiales.",
      },
      {
        value: "oversize",
        label: "Oversize",
        recText:
          "Realizar bruñido oversize en camisa debido a profundidad de rayas.",
      },
    ],
  },
  {
    id: "superficie_exterior",
    label: "Superficie exterior",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "corrosion",
        label: "Corrosión",
        obsText: "Superficie exterior presenta corrosión.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Superficie exterior presenta deformación.",
      },
      {
        value: "desgaste_rayaduras",
        label: "Desg. / Ray.",
        obsText: "Superficie exterior presenta desgaste y rayaduras.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Efectuar limpieza y desengrase de superficie exterior.",
      },
      {
        value: "rectificar",
        label: "Rectificar",
        recText: "Rectificar y acondicionar superficie exterior.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. / Maqu.",
        recText: "Rellenar y maquinar superficie exterior.",
      },
    ],
  },
  {
    id: "diametro_sellado",
    label: "Ø de sellado",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_tolerancia",
        label: "Fuera de Tol.",
        obsText: "Diámetro de sellado fuera de tolerancia.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Diámetro de sellado con deformación.",
      },
      {
        value: "desgaste_rayaduras",
        label: "Desg. / Ray.",
        obsText: "Diámetro de sellado con desgaste y rayaduras.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza técnica de zona de sellado.",
      },
      {
        value: "rectificar",
        label: "Rectificar",
        recText: "Rectificar diámetro de sellado.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. / Maqu.",
        recText: "Rellenar y maquinar diámetro de sellado a medida estándar.",
      },
    ],
  },
  {
    id: "diametro_roscado",
    label: "Ø Roscado",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_servicio",
        label: "Fuera de serv.",
        obsText: "Diámetro roscado fuera de servicio.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Diámetro roscado presenta deformación.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText: "Diámetro roscado presenta daño mecánico.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza y acondicionamiento de roscas.",
      },
      {
        value: "rectificar",
        label: "Rectificar",
        recText: "Repasar hilos de rosca en torno.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. / Maqu.",
        recText: "Rellenar y maquinar nueva rosca.",
      },
    ],
  },
  {
    id: "brida",
    label: "Brida",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "desgaste",
        label: "Desgaste",
        obsText: "Brida presenta desgaste en cara de apoyo.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Brida presenta deformación.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText: "Brida presenta daño mecánico.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza técnica de brida.",
      },
      {
        value: "rectificar",
        label: "Rectificar",
        recText: "Rectificar cara de brida.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. / Maqu.",
        recText: "Rellenar y maquinar brida a dimensiones estándar.",
      },
    ],
  },
  {
    id: "agujero_roscado_brida",
    label: "Agujero Roscado de Brida",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "hilos_desgastados",
        label: "Hilos desg.",
        obsText: "Agujeros roscados de brida con hilos desgastados.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Agujeros roscados de brida deformados.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText: "Agujeros roscados de brida presentan daños.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza de hilos de rosca.",
      },
      {
        value: "rectificar",
        label: "Rectificar",
        recText: "Repasar hilos de rosca con macho.",
      },
      {
        value: "inserto",
        label: "Inserto",
        recText: "Instalar inserto roscado (helicoil) en agujeros de brida.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. / Maqu.",
        recText: "Rellenar y barrena roscar agujeros de brida.",
      },
    ],
    hasQuantity: true,
  },
  {
    id: "diametro_ojo_horquilla",
    label: "Ø Int. de ojo u horquilla",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_tolerancia",
        label: "Fuera de Tol.",
        obsText: "Diámetro interior de ojo u horquilla fuera de tolerancia.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Alojamiento de ojo u horquilla presenta deformación.",
      },
      {
        value: "desgarros",
        label: "Desgarros",
        obsText: "Alojamiento de ojo u horquilla presenta desgarros.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza técnica de alojamiento.",
      },
      {
        value: "rectificar",
        label: "Rectificar",
        recText: "Rectificar diámetro interior.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. / Maqu.",
        recText:
          "Rellenar y barrenar alojamiento de ojo u horquilla a medida nominal.",
      },
    ],
  },
  {
    id: "caras_ext_cancamo",
    label: "Caras ext. de cáncamo",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "desgaste",
        label: "Desgaste",
        obsText: "Caras exteriores de cáncamo presentan desgaste.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Caras exteriores de cáncamo presentan deformación.",
      },
      {
        value: "desgarros",
        label: "Desgarros",
        obsText: "Caras exteriores de cáncamo presentan desgarros.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza de caras de cáncamo.",
      },
      {
        value: "rectificar",
        label: "Rectificar",
        recText: "Rectificar caras de cáncamo.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. / Maqu.",
        recText: "Rellenar y maquinar caras exteriores de cáncamo.",
      },
    ],
  },
  {
    id: "caras_int_horquilla",
    label: "Caras int. de horquilla",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "desgaste",
        label: "Desgaste",
        obsText: "Caras interiores de horquilla presentan desgaste.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Caras interiores de horquilla presentan deformación.",
      },
      {
        value: "desgarros",
        label: "Desgarros",
        obsText: "Caras interiores de horquilla presentan desgarros.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza de caras interiores de horquilla.",
      },
      {
        value: "rectificar",
        label: "Rectificar",
        recText: "Rectificar caras interiores de horquilla.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. / Maqu.",
        recText: "Rellenar y maquinar caras interiores de horquilla.",
      },
    ],
  },
  {
    id: "caneria_externa",
    label: "Cañería externa",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "corrosion",
        label: "Corrosión",
        obsText: "Cañería externa presenta corrosión.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Cañería externa presenta deformación.",
      },
      { value: "otro", label: "Otro", obsText: "Cañería externa dañada." },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza y descarte de obstrucciones en cañería externa.",
      },
      {
        value: "fabricar",
        label: "Fabricar",
        recText: "Fabricar nueva cañería externa según muestra original.",
      },
    ],
  },
  {
    id: "caneria_interna",
    label: "Cañería interna",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "corrosion",
        label: "Corrosión",
        obsText: "Cañería interna presenta corrosión.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Cañería interna presenta deformación.",
      },
      { value: "otro", label: "Otro", obsText: "Cañería interna dañada." },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza y sopleteado de cañería interna.",
      },
      {
        value: "fabricar",
        label: "Fabricar",
        recText: "Fabricar cañería interna según muestra original.",
      },
    ],
  },
  {
    id: "toma_extension",
    label: "Toma extensión",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "hilos_desgastados",
        label: "Hilos desg.",
        obsText: "Toma de extensión presenta hilos desgastados.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Toma de extensión presenta deformación.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText: "Toma de extensión presenta daño mecánico.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza y desengrase de toma de extensión.",
      },
      {
        value: "fabricar",
        label: "Fabricar",
        recText: "Fabricar nueva toma de extensión.",
      },
    ],
  },
  {
    id: "toma_retraccion",
    label: "Toma retracción",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "hilos_desgastados",
        label: "Hilos desg.",
        obsText: "Toma de retracción presenta hilos desgastados.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Toma de retracción presenta deformación.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText: "Toma de retracción presenta daño mecánico.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza y desengrase de toma de retracción.",
      },
      {
        value: "fabricar",
        label: "Fabricar",
        recText: "Fabricar nueva toma de retracción.",
      },
    ],
  },
];

export const FABRICAR_CAMISA_OPTIONS: ChecklistOption[] = [
  { value: "", label: "—" },
  {
    value: "tubo_microbrunido",
    label: "Tubo micro bruñido",
    obsText:
      "Tubo camisa presenta desgaste/daño crítico no recuperable por bruñido.",
    recText: "Fabricar cilindro en tubo micro bruñido según muestra.",
  },
  {
    value: "barra_perforada",
    label: "Barra perforada",
    obsText:
      "Tubo camisa presenta daño severo no recuperable por rectificado/bruñido.",
    recText: "Fabricar cilindro a partir de barra perforada según muestra.",
  },
];

/* =========================================================================
 * 2. CONFIGURACIÓN PARA VÁSTAGO
 * ========================================================================= */
export const VASTAGO_CHECKLIST_CONFIG: ChecklistRowConfig[] = [
  {
    id: "sup_cromada",
    label: "Sup. cromada (rayaduras)",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "leves",
        label: "Leves",
        obsText: "Superficie cromada presenta rayaduras leves.",
      },
      {
        value: "moderadas",
        label: "Moderadas",
        obsText: "Superficie cromada presenta rayaduras moderadas.",
      },
      {
        value: "profundas",
        label: "Profundas",
        obsText:
          "Superficie cromada presenta rayaduras profundas con pérdida de capa de cromo.",
      },
      {
        value: "desgarros",
        label: "Desgarros",
        obsText:
          "Superficie cromada presenta desgarros y desprendimiento severo de cromo.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "pulido",
        label: "Pulido",
        recText:
          "Realizar pulido de vástago para acondicionar superficie cromada.",
      },
      {
        value: "cromado",
        label: "Cromado",
        recText:
          "Efectuar descromado, rectificado de preparación, cromado duro y rectificado final a medida nominal.",
      },
    ],
  },
  {
    id: "sup_interior",
    label: "Sup. interior (rayaduras)",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "leves",
        label: "Leves",
        obsText: "Superficie interior de vástago presenta rayaduras leves.",
      },
      {
        value: "moderadas",
        label: "Moderadas",
        obsText: "Superficie interior de vástago presenta rayaduras moderadas.",
      },
      {
        value: "profundas",
        label: "Profundas",
        obsText: "Superficie interior de vástago presenta rayaduras profundas.",
      },
      {
        value: "desgarros",
        label: "Desgarros",
        obsText:
          "Superficie interior de vástago presenta desgarros de material.",
      },
    ],
    recomendacionPrefix: "Bruñido:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "minimo",
        label: "Mínimo",
        recText: "Realizar bruñido mínimo en diámetro interior de vástago.",
      },
      {
        value: "regular",
        label: "Regular",
        recText:
          "Realizar bruñido regular en diámetro interior de vástago para eliminar rayas superficiales.",
      },
      {
        value: "oversize",
        label: "Oversize",
        recText: "Realizar bruñido oversize en diámetro interior de vástago.",
      },
    ],
  },
  {
    id: "diametro_sellado_b2",
    label: 'Ø de sellado "B2"',
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_tolerancia",
        label: "Fuera de Tol.",
        obsText: "Diámetro de sellado B2 fuera de tolerancia.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Diámetro de sellado B2 con deformación.",
      },
      {
        value: "desgaste_rayaduras",
        label: "Desg. / ray.",
        obsText: "Diámetro de sellado B2 con desgaste y rayaduras.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza técnica de zona de sellado B2.",
      },
      {
        value: "rectificar",
        label: "Rectificar",
        recText: "Rectificar diámetro de sellado B2.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. / Maqu.",
        recText:
          "Rellenar y maquinar diámetro de sellado B2 a medida estándar.",
      },
    ],
  },
  {
    id: "diametro_roscado_espiga",
    label: "Ø Roscado de espiga",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_servicio",
        label: "Fuera de serv.",
        obsText: "Diámetro roscado de espiga fuera de servicio.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Diámetro roscado de espiga presenta deformación.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText: "Diámetro roscado de espiga presenta daño mecánico.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza y acondicionamiento de rosca de espiga.",
      },
      {
        value: "rectificar",
        label: "Rectificar",
        recText: "Repasar hilos de rosca de espiga en torno.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. / Maqu.",
        recText: "Rellenar y maquinar nueva rosca de espiga.",
      },
    ],
  },
  {
    id: "diametro_roscado_cancamo",
    label: "Ø Roscado de cáncamo",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_servicio",
        label: "Fuera de serv.",
        obsText: "Diámetro roscado de cáncamo fuera de servicio.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Diámetro roscado de cáncamo presenta deformación.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText: "Diámetro roscado de cáncamo presenta daño mecánico.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza y acondicionamiento de rosca de cáncamo.",
      },
      {
        value: "rectificar",
        label: "Rectificar",
        recText: "Repasar hilos de rosca de cáncamo en torno.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. / Maqu.",
        recText: "Rellenar y maquinar nueva rosca de cáncamo.",
      },
    ],
  },
  {
    id: "agujero_roscado_cancamo",
    label: "Agujero Rosc. de cáncamo",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "hilos_desgastados",
        label: "Hilos desg.",
        obsText: "Agujero roscado de cáncamo con hilos desgastados.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Agujero roscado de cáncamo deformado.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText: "Agujero roscado de cáncamo presenta daños.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza de hilos de rosca de cáncamo.",
      },
      {
        value: "rectificar",
        label: "Rect. rosca",
        recText: "Repasar hilos de rosca de cáncamo con macho.",
      },
      {
        value: "inserto",
        label: "Inserto",
        recText: "Instalar inserto roscado (helicoil) en cáncamo.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. / Maqu.",
        recText: "Rellenar y barrena roscar agujero de cáncamo.",
      },
    ],
    hasQuantity: true,
  },
  {
    id: "diametro_ojo_horquilla",
    label: "Ø Int. de ojo u horquilla",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_tolerancia",
        label: "Fuera de Tol.",
        obsText: "Diámetro interior de ojo u horquilla fuera de tolerancia.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Alojamiento de ojo u horquilla presenta deformación.",
      },
      {
        value: "desgarros",
        label: "Desgarros",
        obsText: "Alojamiento de ojo u horquilla presenta desgarros.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza técnica de alojamiento.",
      },
      {
        value: "rectificar",
        label: "Rectificar",
        recText: "Rectificar diámetro interior.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. / Maqu.",
        recText:
          "Rellenar y barrenar alojamiento de ojo u horquilla a medida nominal.",
      },
    ],
  },
  {
    id: "caras_ext_cancamo",
    label: "Caras ext. de cáncamo",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "desgaste",
        label: "Desgaste",
        obsText: "Caras exteriores de cáncamo presentan desgaste.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Caras exteriores de cáncamo presentan deformación.",
      },
      {
        value: "desgarros",
        label: "Desgarros",
        obsText: "Caras exteriores de cáncamo presentan desgarros.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza de caras de cáncamo.",
      },
      {
        value: "rectificar",
        label: "Rectificar",
        recText: "Rectificar caras de cáncamo.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. / Maqu.",
        recText: "Rellenar y maquinar caras exteriores de cáncamo.",
      },
    ],
  },
  {
    id: "caras_int_horquilla",
    label: "Caras int. de horquilla",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "desgaste",
        label: "Desgaste",
        obsText: "Caras interiores de horquilla presentan desgaste.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Caras interiores de horquilla presentan deformación.",
      },
      {
        value: "desgarros",
        label: "Desgarros",
        obsText: "Caras interiores de horquilla presentan desgarros.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza de caras interiores de horquilla.",
      },
      {
        value: "rectificar",
        label: "Rectificar",
        recText: "Rectificar caras interiores de horquilla.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. / Maqu.",
        recText: "Rellenar y maquinar caras interiores de horquilla.",
      },
    ],
  },
  {
    id: "caneria_externa",
    label: "Cañería externa",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "corrosion",
        label: "Corrosión",
        obsText: "Cañería externa presenta corrosión.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Cañería externa presenta deformación.",
      },
      { value: "otro", label: "Otro", obsText: "Cañería externa dañada." },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza y descarte de obstrucciones en cañería externa.",
      },
      {
        value: "fabricar",
        label: "Fabricar",
        recText: "Fabricar nueva cañería externa según muestra original.",
      },
    ],
  },
  {
    id: "caneria_interna",
    label: "Cañería interna",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "corrosion",
        label: "Corrosión",
        obsText: "Cañería interna presenta corrosión.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Cañería interna presenta deformación.",
      },
      { value: "otro", label: "Otro", obsText: "Cañería interna dañada." },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza y sopleteado de cañería interna.",
      },
      {
        value: "fabricar",
        label: "Fabricar",
        recText: "Fabricar cañería interna según muestra original.",
      },
    ],
  },
  {
    id: "toma_extension",
    label: "Toma extensión",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "hilos_desgastados",
        label: "Hilos desg.",
        obsText: "Toma de extensión presenta hilos desgastados.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Toma de extensión presenta deformación.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText: "Toma de extensión presenta daño mecánico.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza y desengrase de toma de extensión.",
      },
      {
        value: "fabricar",
        label: "Fabricar",
        recText: "Fabricar nueva toma de extensión.",
      },
    ],
  },
  {
    id: "toma_retraccion",
    label: "Toma retracción",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "hilos_desgastados",
        label: "Hilos desg.",
        obsText: "Toma de retracción presenta hilos desgastados.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Toma de retracción presenta deformación.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText: "Toma de retracción presenta daño mecánico.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza y desengrase de toma de retracción.",
      },
      {
        value: "fabricar",
        label: "Fabricar",
        recText: "Fabricar nueva toma de retracción.",
      },
    ],
  },
];

export const FABRICAR_VASTAGO_OPTIONS: ChecklistOption[] = [
  { value: "", label: "—" },
  {
    value: "barra_cromada",
    label: "Barra cromada",
    obsText:
      "Vástago presenta daño severo/pandeo/desgaste crítico no recuperable por cromado.",
    recText:
      "Fabricar nuevo vástago en barra cromada según muestra original y tolerancias dimensionales.",
  },
  {
    value: "barra_perforada",
    label: "Barra perforada",
    obsText:
      "Vástago tubular presenta daño estructural no recuperable por rectificado.",
    recText:
      "Fabricar nuevo vástago a partir de barra perforada según muestra y especificaciones.",
  },
  {
    value: "tubo_cromado",
    label: "Tubo cromado",
    obsText:
      "Vástago telescópico/tubular presenta daño no recuperable por bruñido/cromado.",
    recText: "Fabricar nuevo vástago en tubo cromado según muestra original.",
  },
];

/* =========================================================================
 * 3. CONFIGURACIÓN PARA TAPA PRINCIPAL
 * ========================================================================= */
export const TAPA_CHECKLIST_CONFIG: ChecklistRowConfig[] = [
  {
    id: "diametro_roscado",
    label: "Ø roscado",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_servicio",
        label: "Fuera de serv.",
        obsText: "Diámetro roscado de tapa fuera de servicio.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Diámetro roscado de tapa presenta deformación.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText: "Diámetro roscado de tapa presenta daño mecánico.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza y acondicionamiento de hilos de rosca de tapa.",
      },
      {
        value: "rectificar_roscado",
        label: "Rectificar roscado",
        recText: "Rectificar roscado de tapa en torno.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. /Maqu.",
        recText: "Rellenar y maquinar nueva rosca de tapa a medida estándar.",
      },
    ],
  },
  {
    id: "pestana_apoyo_sello",
    label: "Pestaña apoyo de sello Principal",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_tolerancia",
        label: "Fuera de Tol.",
        obsText: "Pestaña de apoyo de sello principal fuera de tolerancia.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Pestaña de apoyo de sello principal presenta deformación.",
      },
      {
        value: "desgaste_rayaduras",
        label: "Desg / Ray.",
        obsText:
          "Pestaña de apoyo de sello principal presenta desgaste y rayaduras.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza técnica de pestaña de apoyo de sello principal.",
      },
      {
        value: "acondicionar_respaldo",
        label: "Acond. respaldo",
        recText: "Acondicionar pestaña de respaldo de sello principal.",
      },
    ],
  },
  {
    id: "alojamiento_sellos",
    label: "Alojamiento de sellos",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_tolerancia",
        label: "Fuera de Tol.",
        obsText: "Alojamiento de sellos de tapa principal fuera de tolerancia.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText:
          "Alojamiento de sellos de tapa principal presenta deformación.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText:
          "Alojamiento de sellos de tapa principal presenta desgaste o daños.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza y desengrase de alojamientos de sellos.",
      },
      {
        value: "modificar_alojamiento",
        label: "Modificar aloj.",
        recText:
          "Modificar y acondicionar alojamientos de sellos para nuevo paquete de estanqueidad.",
      },
    ],
  },
  {
    id: "diametro_sellado",
    label: "Ø de sellado",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_tolerancia",
        label: "Fuera de Tol.",
        obsText: "Diámetro de sellado de tapa fuera de tolerancia.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Diámetro de sellado de tapa presenta deformación.",
      },
      {
        value: "desgaste_rayaduras",
        label: "Desg/ Ray.",
        obsText: "Diámetro de sellado de tapa presenta desgaste y rayaduras.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza técnica de zona de sellado.",
      },
      {
        value: "modificar_alojamiento",
        label: "Modificar aloj.",
        recText:
          "Modificar y rectificar zona de sellado a dimensiones estándar.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. /Maqu.",
        recText:
          "Rellenar y maquinar diámetro de sellado de tapa a medida nominal.",
      },
    ],
  },
];

export const FABRICAR_TAPA_OPTIONS: ChecklistOption[] = [
  { value: "", label: "—" },
  {
    value: "segun_muestra",
    label: "Fabricar según muestra",
    obsText: "Tapa principal presenta desgaste/daño crítico no recuperable.",
    recText:
      "Fabricar nueva tapa principal según muestra y tolerancias dimensionales.",
  },
];

/* =========================================================================
 * 4. CONFIGURACIÓN PARA PISTÓN
 * ========================================================================= */
export const PISTON_CHECKLIST_CONFIG: ChecklistRowConfig[] = [
  {
    id: "pestana_apoyo_sello",
    label: "Pestaña apoyo de sello principal:",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_tolerancia",
        label: "Fuera de Tol.",
        obsText:
          "Pestaña de apoyo de sello principal de pistón fuera de tolerancia.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText:
          "Pestaña de apoyo de sello principal de pistón presenta deformación.",
      },
      {
        value: "desgaste_rayaduras",
        label: "Desg. / Ray.",
        obsText:
          "Pestaña de apoyo de sello principal de pistón presenta desgaste y rayaduras.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza técnica de pestaña de apoyo de sello principal.",
      },
      {
        value: "rectificado",
        label: "Rectificado",
        recText: "Rectificar pestaña de apoyo de sello principal de pistón.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. /Maqu.",
        recText:
          "Rellenar y maquinar pestaña de apoyo de sello principal a medida estándar.",
      },
    ],
  },
  {
    id: "diametro_sellado",
    label: "Ø de sellado:",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_tolerancia",
        label: "Fuera de Tol.",
        obsText: "Diámetro de sellado de pistón fuera de tolerancia.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Diámetro de sellado de pistón presenta deformación.",
      },
      {
        value: "desgaste_rayaduras",
        label: "Desg. / Ray.",
        obsText: "Diámetro de sellado de pistón presenta desgaste y rayaduras.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza técnica de diámetro de sellado de pistón.",
      },
      {
        value: "rectificado",
        label: "Rectificado",
        recText: "Rectificar diámetro de sellado de pistón.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. /Maqu.",
        recText:
          "Rellenar y maquinar diámetro de sellado de pistón a medida estándar.",
      },
    ],
  },
  {
    id: "diametro_roscado",
    label: "Ø roscado:",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_servicio",
        label: "Fuera de serv.",
        obsText: "Diámetro roscado de pistón fuera de servicio.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Diámetro roscado de pistón presenta deformación.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText: "Diámetro roscado de pistón presenta daño mecánico.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza y reacondicionamiento de rosca de pistón.",
      },
      {
        value: "rectificado",
        label: "Rectificado",
        recText: "Repasar y rectificar hilos de rosca de pistón.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. /Maqu.",
        recText: "Rellenar y maquinar nueva rosca de pistón a medida estándar.",
      },
    ],
  },
  {
    id: "alojamiento_sellos",
    label: "Aloj. de sellos",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_tolerancia",
        label: "Fuera de Tol.",
        obsText:
          "Alojamiento de sellos de pistón fuera de tolerancia dimensional.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Alojamiento de sellos de pistón presenta deformación.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText: "Alojamiento de sellos de pistón presenta desgaste o daños.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza y desengrase de alojamientos de sellos de pistón.",
      },
      {
        value: "rectificado",
        label: "Rectificado",
        recText: "Rectificar y calibrar alojamientos de sellos de pistón.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. /Maqu.",
        recText:
          "Rellenar y maquinar alojamientos de sellos de pistón a medida nominal.",
      },
    ],
  },
  {
    id: "ranuras_agujeros_llave",
    label: "Ranuras/agujeros para llave:",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_servicio",
        label: "Ros. F. / Serv.",
        obsText: "Ranuras / agujeros para llave de pistón fuera de servicio.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText:
          "Ranuras / agujeros para llave de pistón presentan deformación.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText:
          "Ranuras / agujeros para llave de pistón presentan daños mecánicos.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza técnica de ranuras y agujeros para llave de pistón.",
      },
      {
        value: "rectificado",
        label: "Rectificado",
        recText:
          "Acondicionar y rectificar ranuras y agujeros para llave de pistón.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. /Maqu.",
        recText:
          "Rellenar y maquinar nuevas ranuras / agujeros para llave de pistón.",
      },
    ],
  },
  {
    id: "valvulas",
    label: "Válvulas:",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_servicio",
        label: "Fuera de Serv.",
        obsText: "Válvulas de pistón fuera de servicio.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "reemplazo",
        label: "Reemplazo",
        recText: "Reemplazar válvulas de pistón por nuevas.",
      },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza y prueba funcional de válvulas de pistón.",
      },
    ],
  },
];

export const FABRICAR_PISTON_OPTIONS: ChecklistOption[] = [
  { value: "", label: "—" },
  {
    value: "segun_muestra",
    label: "Fabricar según muestra",
    obsText: "Pistón presenta desgaste/daño crítico no recuperable.",
    recText: "Fabricar nuevo pistón según muestra y tolerancias dimensionales.",
  },
];

/* =========================================================================
 * 5. CONFIGURACIÓN PARA TAPA POSTERIOR
 * ========================================================================= */
export const TAPA_POSTERIOR_CHECKLIST_CONFIG: ChecklistRowConfig[] = [
  {
    id: "diametro_roscado",
    label: "Ø roscado",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_servicio",
        label: "Fuera de serv.",
        obsText: "Diámetro roscado de tapa posterior fuera de servicio.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Diámetro roscado de tapa posterior presenta deformación.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText: "Diámetro roscado de tapa posterior presenta daño mecánico.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText:
          "Limpieza y acondicionamiento de hilos de rosca de tapa posterior.",
      },
      {
        value: "rectificar_roscado",
        label: "Rectificar roscado",
        recText: "Rectificar roscado de tapa posterior en torno.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. /Maqu.",
        recText:
          "Rellenar y maquinar nueva rosca de tapa posterior a medida estándar.",
      },
    ],
  },
  {
    id: "pestana_apoyo_sello",
    label: "Pestaña apoyo de sello Principal",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_tolerancia",
        label: "Fuera de Tol.",
        obsText:
          "Pestaña de apoyo de sello de tapa posterior fuera de tolerancia.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText:
          "Pestaña de apoyo de sello de tapa posterior presenta deformación.",
      },
      {
        value: "desgaste_rayaduras",
        label: "Desg / Ray.",
        obsText:
          "Pestaña de apoyo de sello de tapa posterior presenta desgaste y rayaduras.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText:
          "Limpieza técnica de pestaña de apoyo de sello de tapa posterior.",
      },
      {
        value: "acondicionar_respaldo",
        label: "Acond. respaldo",
        recText: "Acondicionar pestaña de respaldo de sello de tapa posterior.",
      },
    ],
  },
  {
    id: "alojamiento_sellos",
    label: "Alojamiento de sellos",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_tolerancia",
        label: "Fuera de Tol.",
        obsText:
          "Alojamiento de sellos de tapa posterior fuera de tolerancia dimensional.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText:
          "Alojamiento de sellos de tapa posterior presenta deformación.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText:
          "Alojamiento de sellos de tapa posterior presenta desgaste o daños.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText:
          "Limpieza y desengrase de alojamientos de sellos de tapa posterior.",
      },
      {
        value: "modificar_alojamiento",
        label: "Modificar aloj.",
        recText:
          "Modificar y acondicionar alojamientos de sellos de tapa posterior.",
      },
    ],
  },
  {
    id: "diametro_sellado",
    label: "Ø de sellado",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_tolerancia",
        label: "Fuera de Tol.",
        obsText: "Diámetro de sellado de tapa posterior fuera de tolerancia.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Diámetro de sellado de tapa posterior presenta deformación.",
      },
      {
        value: "desgaste_rayaduras",
        label: "Desg / Ray.",
        obsText:
          "Diámetro de sellado de tapa posterior presenta desgaste y rayaduras.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza técnica de zona de sellado de tapa posterior.",
      },
      {
        value: "modificar_alojamiento",
        label: "Modificar aloj.",
        recText:
          "Modificar y rectificar zona de sellado de tapa posterior a dimensiones estándar.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. /Maqu.",
        recText:
          "Rellenar y maquinar diámetro de sellado de tapa posterior a medida nominal.",
      },
    ],
  },
];

export const FABRICAR_TAPA_POSTERIOR_OPTIONS: ChecklistOption[] = [
  { value: "", label: "—" },
  {
    value: "segun_muestra",
    label: "Fabricar según muestra",
    obsText: "Tapa posterior presenta desgaste/daño crítico no recuperable.",
    recText:
      "Fabricar nueva tapa posterior según muestra y tolerancias dimensionales.",
  },
];

/* =========================================================================
 * 6. CONFIGURACIÓN PARA BRIDA ROSCADA
 * ========================================================================= */
export const BRIDA_CHECKLIST_CONFIG: ChecklistRowConfig[] = [
  {
    id: "diametro_exterior",
    label: "Ø Exterior",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_servicio",
        label: "Fuera de serv.",
        obsText:
          "Diámetro exterior de brida fuera de servicio por desgaste o deformación.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Diámetro exterior de brida presenta deformación.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText: "Diámetro exterior de brida presenta daños o golpes.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza técnica y desengrase de diámetro exterior de brida.",
      },
      {
        value: "rectificado",
        label: "Rectificado",
        recText: "Rectificar diámetro exterior de brida.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. /Maqu.",
        recText:
          "Rellenar y maquinar diámetro exterior de brida a medidas nominales.",
      },
    ],
  },
  {
    id: "diametro_roscado",
    label: "Ø roscado",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_servicio",
        label: "Fuera de serv.",
        obsText:
          "Diámetro roscado de brida fuera de servicio por hilos dañados o desgaste severo.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Diámetro roscado de brida presenta deformación.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText: "Diámetro roscado de brida presenta desgaste en hilos.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza profunda y desoxidado de rosca de brida.",
      },
      {
        value: "rectificar_roscado",
        label: "Rectificar roscado",
        recText: "Repasar y rectificar hilos de rosca de brida.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. /Maqu.",
        recText: "Rellenar y maquinar nuevo roscado de brida a paso nominal.",
      },
    ],
  },
  {
    id: "ranuras_agujeros_llave",
    label: "Ranuras agujeros para llave",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_servicio",
        label: "Fuera de serv.",
        obsText:
          "Ranuras o agujeros para llave de brida fuera de servicio por rotura o deformación crítica.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText:
          "Ranuras o agujeros para llave de brida presentan deformación.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText:
          "Ranuras o agujeros para llave de brida presentan desgaste o melladuras.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText:
          "Limpieza y desbarbado de ranuras y agujeros para llave de brida.",
      },
      {
        value: "rectificado",
        label: "Rectificado",
        recText:
          "Rectificar y acondicionar ranuras y agujeros para llave de brida.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. /Maqu.",
        recText: "Rellenar y maquinar ranuras y agujeros para llave de brida.",
      },
    ],
  },
];

export const FABRICAR_BRIDA_OPTIONS: ChecklistOption[] = [
  { value: "", label: "—" },
  {
    value: "segun_muestra",
    label: "Fabricar según muestra",
    obsText: "Brida presenta desgaste/daño crítico no recuperable.",
    recText:
      "Fabricar nueva brida roscada según muestra y tolerancias dimensionales.",
  },
];

/* =========================================================================
 * 7. CONFIGURACIÓN PARA SOBRE-TAPA / PORTA-TAPA
 * ========================================================================= */
export const SOBRE_TAPA_CHECKLIST_CONFIG: ChecklistRowConfig[] = [
  {
    id: "diametro_exterior",
    label: "Ø Exterior",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_servicio",
        label: "Fuera de serv.",
        obsText:
          "Diámetro exterior de sobre-tapa fuera de servicio por desgaste o deformación.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Diámetro exterior de sobre-tapa presenta deformación.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText: "Diámetro exterior de sobre-tapa presenta daños o golpes.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText:
          "Limpieza técnica y desengrase de diámetro exterior de sobre-tapa.",
      },
      {
        value: "rectificado",
        label: "Rectificado",
        recText: "Rectificar diámetro exterior de sobre-tapa.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. /Maqu.",
        recText:
          "Rellenar y maquinar diámetro exterior de sobre-tapa a medidas nominales.",
      },
    ],
  },
  {
    id: "diametro_roscado",
    label: "Ø roscado",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_servicio",
        label: "Fuera de serv.",
        obsText:
          "Diámetro roscado de sobre-tapa fuera de servicio por hilos dañados o desgaste severo.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Diámetro roscado de sobre-tapa presenta deformación.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText: "Diámetro roscado de sobre-tapa presenta desgaste en hilos.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza profunda y desoxidado de rosca de sobre-tapa.",
      },
      {
        value: "rectificar_roscado",
        label: "Rectificar roscado",
        recText: "Repasar y rectificar hilos de rosca de sobre-tapa.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. /Maqu.",
        recText:
          "Rellenar y maquinar nuevo roscado de sobre-tapa a paso nominal.",
      },
    ],
  },
  {
    id: "diametro_sellado_sobretapa",
    label: "Ø de sellado sobre/porta Tapa",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_tolerancia",
        label: "Fuera de Tol.",
        obsText:
          "Diámetro de sellado de sobre-tapa fuera de tolerancia dimensional.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Diámetro de sellado de sobre-tapa presenta deformación.",
      },
      {
        value: "desgaste_rayaduras",
        label: "Desg / Ray",
        obsText:
          "Diámetro de sellado de sobre-tapa presenta desgaste y rayaduras.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText: "Limpieza técnica de zona de sellado de sobre-tapa.",
      },
      {
        value: "modificar_alojamiento",
        label: "Modificar aloj.",
        recText:
          "Modificar y rectificar zona de sellado y alojamiento de sobre-tapa a dimensiones estándar.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. /Maqu.",
        recText:
          "Rellenar y maquinar diámetro de sellado de sobre-tapa a medida nominal.",
      },
    ],
  },
];

export const FABRICAR_SOBRE_TAPA_OPTIONS: ChecklistOption[] = [
  { value: "", label: "—" },
  {
    value: "segun_muestra",
    label: "Fabricar según muestra",
    obsText: "Sobre-tapa presenta desgaste/daño crítico no recuperable.",
    recText:
      "Fabricar nueva sobre-tapa según muestra y tolerancias dimensionales.",
  },
];

/* =========================================================================
 * 8. CONFIGURACIÓN PARA CUERPO INTERMEDIO
 * ========================================================================= */
export const CUERPO_INTERMEDIO_CHECKLIST_CONFIG: ChecklistRowConfig[] = [
  {
    id: "sup_cromada",
    label: "Sup. cromada (rayaduras)",
    resultadoOptions: [
      { value: "", label: "—" },
      {
        value: "leves",
        label: "Leves",
        obsText:
          "Superficie cromada de cuerpo intermedio presenta rayaduras leves.",
      },
      {
        value: "moderadas",
        label: "Moderadas",
        obsText:
          "Superficie cromada de cuerpo intermedio presenta rayaduras moderadas.",
      },
      {
        value: "profundas",
        label: "Profundas",
        obsText:
          "Superficie cromada de cuerpo intermedio presenta rayaduras profundas con pérdida de cromo.",
      },
      {
        value: "desgarros",
        label: "Desgarros",
        obsText:
          "Superficie cromada de cuerpo intermedio presenta desgarros y desprendimiento de cromo.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "pulido",
        label: "Pulido",
        recText:
          "Realizar pulido de cuerpo intermedio para acondicionar superficie cromada.",
      },
      {
        value: "cromado",
        label: "Cromado",
        recText:
          "Efectuar descromado, rectificado de preparación, cromado duro y rectificado final a medida nominal de cuerpo intermedio.",
      },
    ],
  },
  {
    id: "sup_interior",
    label: "Sup. interior (rayaduras)",
    resultadoOptions: [
      { value: "", label: "—" },
      {
        value: "leves",
        label: "Leves",
        obsText:
          "Superficie interior de cuerpo intermedio presenta rayaduras leves.",
      },
      {
        value: "moderadas",
        label: "Moderadas",
        obsText:
          "Superficie interior de cuerpo intermedio presenta rayaduras moderadas.",
      },
      {
        value: "profundas",
        label: "Profundas",
        obsText:
          "Superficie interior de cuerpo intermedio presenta rayaduras profundas.",
      },
      {
        value: "desgarros",
        label: "Desgarros",
        obsText:
          "Superficie interior de cuerpo intermedio presenta desgarros de material.",
      },
    ],
    recomendacionPrefix: "Bruñido:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "minimo",
        label: "Mínimo",
        recText:
          "Realizar bruñido mínimo en diámetro interior de cuerpo intermedio.",
      },
      {
        value: "regular",
        label: "Regular",
        recText:
          "Realizar bruñido regular en diámetro interior de cuerpo intermedio para eliminar rayas superficiales.",
      },
      {
        value: "oversize",
        label: "Oversize",
        recText:
          "Realizar bruñido oversize en cuerpo intermedio debido a profundidad de rayas.",
      },
    ],
  },
  {
    id: "pestana_apoyo_sello",
    label: "Pestaña apoyo de sello principal",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_tolerancia",
        label: "Fuera de Tol.",
        obsText:
          "Pestaña de apoyo de sello principal de cuerpo intermedio fuera de tolerancia dimensional.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText:
          "Pestaña de apoyo de sello principal de cuerpo intermedio presenta deformación.",
      },
      {
        value: "desgaste_rayaduras",
        label: "Desg. / Ray.",
        obsText:
          "Pestaña de apoyo de sello principal de cuerpo intermedio presenta desgaste y rayaduras.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText:
          "Limpieza técnica y desengrase de pestaña de apoyo de sello principal de cuerpo intermedio.",
      },
      {
        value: "rectificado",
        label: "Rectificado",
        recText:
          "Rectificar pestaña de apoyo de sello principal de cuerpo intermedio.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. /Maqu.",
        recText:
          "Rellenar y maquinar pestaña de apoyo de sello principal de cuerpo intermedio a medidas nominales.",
      },
    ],
  },
  {
    id: "diametro_sellado_tapa",
    label: "Ø de sellado para tapa",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_tolerancia",
        label: "Fuera de Tol.",
        obsText:
          "Diámetro de sellado para tapa de cuerpo intermedio fuera de tolerancia dimensional.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText:
          "Diámetro de sellado para tapa de cuerpo intermedio presenta deformación.",
      },
      {
        value: "desgaste_rayaduras",
        label: "Desg. / Ray.",
        obsText:
          "Diámetro de sellado para tapa de cuerpo intermedio presenta desgaste y rayaduras.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText:
          "Limpieza técnica de diámetro de sellado para tapa de cuerpo intermedio.",
      },
      {
        value: "rectificado",
        label: "Rectificado",
        recText:
          "Rectificar diámetro de sellado para tapa de cuerpo intermedio.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. /Maqu.",
        recText:
          "Rellenar y maquinar diámetro de sellado para tapa de cuerpo intermedio a medida nominal.",
      },
    ],
  },
  {
    id: "diametro_roscado",
    label: "Ø roscado",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_servicio",
        label: "Fuera de serv.",
        obsText:
          "Diámetro roscado de cuerpo intermedio fuera de servicio por hilos dañados o desgaste severo.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText: "Diámetro roscado de cuerpo intermedio presenta deformación.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText:
          "Diámetro roscado de cuerpo intermedio presenta desgaste en hilos.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText:
          "Limpieza profunda y desoxidado de rosca de cuerpo intermedio.",
      },
      {
        value: "rectificado",
        label: "Rectificado",
        recText: "Repasar y rectificar hilos de rosca de cuerpo intermedio.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. /Maqu.",
        recText:
          "Rellenar y maquinar nuevo roscado de cuerpo intermedio a paso nominal.",
      },
    ],
  },
  {
    id: "alojamiento_sellos",
    label: "Aloj. de sellos",
    resultadoOptions: [
      { value: "", label: "—" },
      { value: "ok", label: "OK" },
      {
        value: "fuera_tolerancia",
        label: "Fuera de Tol.",
        obsText:
          "Alojamiento de sellos de cuerpo intermedio fuera de tolerancia dimensional.",
      },
      {
        value: "deformacion",
        label: "Deformación",
        obsText:
          "Alojamiento de sellos de cuerpo intermedio presenta deformación.",
      },
      {
        value: "otro",
        label: "Otro",
        obsText:
          "Alojamiento de sellos de cuerpo intermedio presenta desgaste o daños.",
      },
    ],
    recomendacionPrefix: "Requiere:",
    recomendacionOptions: [
      { value: "", label: "—" },
      {
        value: "limpieza",
        label: "Limpieza",
        recText:
          "Limpieza técnica y desengrase de alojamientos de sellos de cuerpo intermedio.",
      },
      {
        value: "rectificado",
        label: "Rectificado",
        recText:
          "Rectificar y acondicionar alojamientos de sellos de cuerpo intermedio.",
      },
      {
        value: "relleno_maquinado",
        label: "Rell. /Maqu.",
        recText:
          "Rellenar y maquinar alojamientos de sellos de cuerpo intermedio.",
      },
    ],
  },
];

export const FABRICAR_CUERPO_INTERMEDIO_OPTIONS: ChecklistOption[] = [
  { value: "", label: "—" },
  {
    value: "tubo_cromado",
    label: "Tubo cromado (tubo Cr)",
    obsText:
      "Cuerpo intermedio presenta daño crítico no recuperable por cromado/bruñido.",
    recText:
      "Fabricar nuevo cuerpo intermedio en tubo cromado según muestra y tolerancias dimensionales.",
  },
  {
    value: "barra_perforada",
    label: "Barra perforada (Barra perf.)",
    obsText:
      "Cuerpo intermedio presenta daño severo no recuperable por rectificado/bruñido.",
    recText:
      "Fabricar nuevo cuerpo intermedio a partir de barra perforada según muestra.",
  },
];

/* =========================================================================
 * 9. FUNCIONES DE RESOLUCIÓN Y GENERACIÓN
 * ========================================================================= */

export function getWorkshopConfigForComponent(componentType: string): {
  pieceKind:
    | "camisa"
    | "vastago"
    | "tapa"
    | "tapa_posterior"
    | "piston"
    | "brida"
    | "sobre_tapa"
    | "cuerpo_intermedio";
  title: string;
  config: ChecklistRowConfig[];
  fabricarLabel: string;
  fabricarOptions: ChecklistOption[];
} | null {
  const normalized = componentType.toLowerCase().trim();

  // 1. Cilindro / Camisa
  if (normalized.includes("camisa") || normalized.includes("cilindro")) {
    return {
      pieceKind: "camisa",
      title: "Ficha de evaluación de taller (Cilindro / Camisa)",
      config: CAMISA_CHECKLIST_CONFIG,
      fabricarLabel: "Fabricar camisa nueva:",
      fabricarOptions: FABRICAR_CAMISA_OPTIONS,
    };
  }

  // 2. Vástago
  if (normalized.includes("vastago") || normalized.includes("vástago")) {
    return {
      pieceKind: "vastago",
      title: "Ficha de evaluación de taller (Vástago)",
      config: VASTAGO_CHECKLIST_CONFIG,
      fabricarLabel: "Fabricar vástago nuevo:",
      fabricarOptions: FABRICAR_VASTAGO_OPTIONS,
    };
  }

  // 3. Tapa posterior
  if (
    normalized.includes("tapa posterior") ||
    normalized.includes("tapa trasera") ||
    normalized.includes("tapa de fondo") ||
    normalized.includes("culata posterior") ||
    normalized.includes("fondo")
  ) {
    return {
      pieceKind: "tapa_posterior",
      title: "Ficha de evaluación de taller (Tapa posterior)",
      config: TAPA_POSTERIOR_CHECKLIST_CONFIG,
      fabricarLabel: "Fabricar tapa posterior nueva:",
      fabricarOptions: FABRICAR_TAPA_POSTERIOR_OPTIONS,
    };
  }

  // 4. Sobre-tapa / Porta-Tapa
  if (
    normalized.includes("sobre-tapa") ||
    normalized.includes("porta-tapa") ||
    normalized.includes("sobretapa") ||
    normalized.includes("portatapa") ||
    normalized.includes("sobre tapa") ||
    normalized.includes("porta tapa") ||
    normalized.includes("tapa de cuerpo")
  ) {
    return {
      pieceKind: "sobre_tapa",
      title: "Ficha de evaluación de taller (Sobre-tapa / Porta-Tapa)",
      config: SOBRE_TAPA_CHECKLIST_CONFIG,
      fabricarLabel: "Fabricar sobre-tapa nueva:",
      fabricarOptions: FABRICAR_SOBRE_TAPA_OPTIONS,
    };
  }

  // 5. Tapa principal (específica, sin capturar otras tapas)
  if (
    normalized.includes("tapa principal") ||
    normalized.includes("tapa delantera") ||
    normalized === "tapa"
  ) {
    return {
      pieceKind: "tapa",
      title: "Ficha de evaluación de taller (Tapa principal)",
      config: TAPA_CHECKLIST_CONFIG,
      fabricarLabel: "Fabricar tapa principal nueva:",
      fabricarOptions: FABRICAR_TAPA_OPTIONS,
    };
  }

  // 6. Pistón / Émbolo
  if (
    normalized.includes("piston") ||
    normalized.includes("pistón") ||
    normalized.includes("embolo") ||
    normalized.includes("émbolo")
  ) {
    return {
      pieceKind: "piston",
      title: "Ficha de evaluación de taller (Pistón)",
      config: PISTON_CHECKLIST_CONFIG,
      fabricarLabel: "Fabricar pistón nuevo:",
      fabricarOptions: FABRICAR_PISTON_OPTIONS,
    };
  }

  // 7. Brida roscada
  if (normalized.includes("brida")) {
    return {
      pieceKind: "brida",
      title: "Ficha de evaluación de taller (Brida roscada)",
      config: BRIDA_CHECKLIST_CONFIG,
      fabricarLabel: "Fabricar brida roscada nueva:",
      fabricarOptions: FABRICAR_BRIDA_OPTIONS,
    };
  }

  // 8. Cuerpo intermedio
  if (
    normalized.includes("cuerpo intermedio") ||
    normalized.includes("intermedio")
  ) {
    return {
      pieceKind: "cuerpo_intermedio",
      title: "Ficha de evaluación de taller (Cuerpo intermedio)",
      config: CUERPO_INTERMEDIO_CHECKLIST_CONFIG,
      fabricarLabel: "Fabricar cuerpo intermedio nuevo:",
      fabricarOptions: FABRICAR_CUERPO_INTERMEDIO_OPTIONS,
    };
  }

  return null;
}

/**
 * Genera textos de observaciones y recomendaciones técnicas basados en las selecciones
 */
export function generateWorkshopTexts(
  state: WorkshopEvaluationState,
  config: ChecklistRowConfig[] = CAMISA_CHECKLIST_CONFIG,
  fabricarOptions: ChecklistOption[] = FABRICAR_CAMISA_OPTIONS,
): { comentarios: string[]; recomendaciones: string[] } {
  const comentarios: string[] = [];
  const recomendaciones: string[] = [];

  for (const row of config) {
    const itemVal = state.items[row.id];
    if (!itemVal) continue;

    // Observación (excluyendo 'ok' que significa sin daño)
    if (itemVal.resultado && itemVal.resultado !== "ok") {
      const opt = row.resultadoOptions.find(
        (o) => o.value === itemVal.resultado,
      );
      if (opt?.obsText) {
        comentarios.push(opt.obsText);
      }
    }

    // Recomendación
    if (itemVal.recomendacion) {
      const opt = row.recomendacionOptions.find(
        (o) => o.value === itemVal.recomendacion,
      );
      if (opt?.recText) {
        let text = opt.recText;
        if (row.hasQuantity && itemVal.cantidad && itemVal.cantidad > 0) {
          text = text.replace(
            /en (agujeros de brida|cáncamo)\.$/,
            `en $1 (${itemVal.cantidad} ${itemVal.cantidad === 1 ? "unidad" : "unidades"}).`,
          );
        }
        recomendaciones.push(text);
      }
    }
  }

  // Decisión de fabricar pieza
  const fabValue =
    state.fabricar ||
    state.fabricarCamisa ||
    state.fabricarVastago ||
    state.fabricarTapa ||
    state.fabricarTapaPosterior ||
    state.fabricarPiston ||
    state.fabricarBrida ||
    state.fabricarSobreTapa ||
    state.fabricarCuerpoIntermedio;
  if (fabValue) {
    const fabOpt = fabricarOptions.find((f) => f.value === fabValue);
    if (fabOpt?.obsText) {
      comentarios.push(fabOpt.obsText);
    }
    if (fabOpt?.recText) {
      recomendaciones.push(fabOpt.recText);
    }
  }

  return { comentarios, recomendaciones };
}

/**
 * Combina texto nuevo generado con el texto existente del textarea
 */
export function mergeWorkshopText(
  existingText: string,
  newSentences: string[],
): string {
  if (!newSentences.length) return existingText;
  const trimmed = existingText.trim();
  if (!trimmed) {
    return newSentences.join("\n");
  }

  const existingLines = trimmed.split("\n").map((l) => l.trim().toLowerCase());
  const toAdd = newSentences.filter(
    (s) => !existingLines.includes(s.trim().toLowerCase()),
  );

  if (!toAdd.length) return existingText;
  return `${trimmed}\n${toAdd.join("\n")}`;
}
