# R80 · Esquema original 2D y lecturas agrupadas

Estado: implementado y validado localmente; compilación, 104 pruebas y UI escritorio/móvil en [hito 12](../docs/HITO-12-cotas-2d-cuerpo-intermedio.md). La pausa anterior y el código parcial del resumen quedaron superados por el pedido de continuación de Bryan.

Precisión posterior [R82](014-cuerpo-intermedio-textos.md): PLANTILLA.docx aclara A1–A4 como Ø de vástago, que se usa en captura/consulta sin cambiar valores. Incorpora cuerpo intermedio opcional con hojas propias y tabla Word editable. Esta extensión sustituye sólo el límite previo de no ampliar Word/PDF para la nueva pieza; las cuatro imágenes originales y los archivos históricos se conservan.

22-10-2026, America/Lima. Bryan pide mejorar 2D, recuperar nombres originales y agrupar A1–A4 en una fila con símbolo de diámetro.

Fuente cotejada: página 5 de OT 2321, SHA-256 04522dececd2d4eb7202c3e3a71261627b14f6af1679a6a615e560da508fd7a8. Los cuatro diagram PNG existentes son recortes del original: camisa [53,125,288,77], vástago [50,311,292,70], tapa [45,493,211,115], pistón [320,493,220,118], coordenadas PDF. Mantener bytes/proporción, sin redibujar piezas ni convertir el esquema en CAD a escala. Vista ajustada, zoom y ampliación dentro de la app; resaltar referencias existentes sin ocultar el dibujo.

Nombres desde tablas originales: camisa A1–A4 Ø interior, B1 Ø de sellado, C Ø exterior, D longitud de bruñido, E longitud total; vástago A1–A4 rotulado Ø interior en el original, B1 Ø espiga, D longitud de cromado y E total. F/G/H/I en ambas piezas: Ø interior de ojo/horquilla, Ø interior de cojinete/rótula, ancho de ojo/horquilla y longitud entre caras interiores. Tapa: A Ø exterior, B Ø apoyo de sello principal, C Ø de sellado, D longitud total. Pistón: A Ø exterior, B Ø interior, C Ø de sellado, D longitud total. Vástago B2/C tienen referencia gráfica sin nombre de tabla confirmado: no inventar denominación.

El dibujo de camisa usa B y la tabla B1; la asociación es sólo visual. No renombrar ni fusionar valores B/B1. El rótulo Ø interior del vástago pertenece al PDF histórico; la nueva plantilla R82 aclara el nombre Ø de vástago para la interfaz. No reescribir valores/documentos históricos ni validar un criterio mecánico por ese nombre.

Editor: grupos compactos de hasta cuatro casillas por fila, A1–A4 juntos, valor/unidad por referencia. Mostrar descripción/símbolo y conservar etiquetas accesibles estables. Cotas adicionales, ceros, guiones, textos y unidades ausentes permanecen independientes/editables; no inferir unidades o tolerancias. La selección de cota enlaza lectura y ubicación del rótulo 2D; sin anclaje confirmado no dibujar uno supuesto. Mismo diccionario de nombres en consulta del visor y editor; 3D sigue ilustrativo y de sólo lectura.

TDD previo: nombres por pieza y símbolos, agrupación A1–A4, preservación literal/independencia B/B1/adicionales/unidades solas, coordenadas de rótulos acotadas a cada imagen. UI escritorio/móvil: cuatro lecturas en una fila, edición/selección, zoom/ampliación, referencias de cuatro piezas, Escape/foco y valores restaurados sin guardar. No modificar Word/PDF, imagen fuente, geometría 3D ni datos guardados para esta mejora de captura/consulta.
