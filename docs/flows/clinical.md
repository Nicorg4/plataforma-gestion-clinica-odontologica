# Atención clínica

Flujos FLOW-25 a FLOW-28. Índice general en [README.md](README.md).

Toda la información clínica (historia, perfil, odontograma y archivos) exige `clinical:read` o `clinical:write`, que solo tiene el rol Odontólogo. Un admin puro y recepción reciben 403 desde la API aunque conozcan el ID del paciente o del archivo, y la interfaz no les muestra esas pestañas. Cada lectura de la historia y del perfil queda auditada sin contenido.

```mermaid
flowchart TB
  O([Odontólogo]) --> I[Inicio: Próximo paciente / — accesos rápidos › Próximo]
  I --> F[Ficha del paciente]
  F --> H[Historia clínica · FLOW-25]
  H --> H1[Nueva nota de evolución — vinculada al turno del día]
  H1 --> H2{¿Hay un error?}
  H2 -- Sí --> H3[Agregar corrección — la nota original no cambia]
  F --> P[Perfil clínico y alertas · FLOW-26]
  F --> OD[Odontograma · FLOW-27]
  OD --> OD1[Registrar condición por pieza — o superficie]
  OD1 --> OD2[Estado actual derivado — + historial completo]
  F --> AR[Archivos · FLOW-28]
  AR --> AR1{¿PDF, JPG o PNG reales — y dentro del tamaño?}
  AR1 -- No --> AR2[Rechazado]
  AR1 -- Sí --> AR3[Guardado fuera de lo público, — descarga auditada]
  F --> T[Tratamiento · FLOW-29]
```

## FLOW-25 Historia clínica y correcciones

| Campo | Detalle |
|---|---|
| Objetivo | Registrar la evolución de cada atención con fecha y autor. |
| Actor | `clinical:write` (odontólogo con perfil profesional). |
| Controles | Ficha › **Historia clínica**: «Nueva nota de evolución», «Turno» (vincula la nota a un turno del día o «Sin turno»), **Guardar**; en cada nota, **Agregar corrección** («Corrección»). |
| Reglas | Las notas son de solo agregado: un trigger de la base rechaza modificarlas o borrarlas. Una corrección se vincula a la nota original, no a otra corrección ni a una nota de otro paciente. No se registran notas a un paciente archivado. Un odontólogo sin perfil profesional no puede escribir. |
| Endpoints | `GET/POST /api/patients/{id}/clinical`, `POST /api/patients/{id}/clinical/{entryId}/corrections`. |
| Entidades | `ClinicalEntry` (`EVOLUTION` o `CORRECTION`), auditoría `CLINICAL_HISTORY_VIEWED`, `CLINICAL_ENTRY_CREATED`, `CLINICAL_ENTRY_CORRECTED` sin contenido. |
| Efectos | El inicio del odontólogo muestra «Atenciones sin nota clínica» hasta que se vincula una nota al turno atendido. |
| Código y pruebas | `backend/src/modules/clinical/*`, `components/clinical/clinical-history.tsx`; `clinical.test.ts`, `rbac.test.ts`, E2E 05 (incluye 403 por API para recepción). |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-26 Perfil clínico y alertas

| Campo | Detalle |
|---|---|
| Objetivo | Tener a la vista alergias, medicación, antecedentes y alertas. |
| Actor | `clinical:write`. |
| Controles | Resumen › tarjeta **Perfil clínico** › editar «Alertas», alergias, medicación, antecedentes; la alerta se muestra arriba de la ficha en rojo para el odontólogo. |
| Reglas | Cada guardado crea una versión nueva; las anteriores se conservan. |
| Endpoints | `GET/PUT /api/patients/{id}/clinical/profile`. |
| Entidades | `ClinicalProfile` (versionado), auditoría `CLINICAL_PROFILE_VIEWED` y `CLINICAL_PROFILE_UPDATED`. |
| Código y pruebas | `components/clinical/clinical-profile-card.tsx`; `clinical.test.ts`, E2E 08. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-27 Odontograma

| Campo | Detalle |
|---|---|
| Objetivo | Registrar el estado de cada pieza con la numeración FDI. |
| Actor | `clinical:read/write`. |
| Controles | Ficha › **Odontograma**: «Dentición» (permanente o temporal), grilla de «Piezas dentarias», panel «Registrar condición» con «Pieza», superficies (M, D, V, L, O), condición y «Observación (opcional)»; secciones **Estado actual**, **Planificado**, **Realizado** e **Historial**. |
| Reglas | Piezas 11 a 48 y 51 a 85. Condiciones: sana, caries, restauración, restauración provisoria, corona, conducto, implante, fractura, ausente, extracción indicada, sellador y prótesis. Las de pieza completa no llevan superficies y reemplazan lo anterior de esa pieza. Marcar sana una superficie la limpia. Los hallazgos no se editan: el estado actual se deriva del último registro (con desempate por identificador cuando coinciden la fecha y la hora). Planificado viene de los ítems del plan; realizado, de las prestaciones con pieza. |
| Endpoints | `GET /api/patients/{id}/odontogram`, `POST /api/patients/{id}/odontogram/findings`. |
| Entidades | `ToothFinding`, auditoría `ODONTOGRAM_UPDATED` con la pieza. |
| Código y pruebas | `backend/src/modules/odontogram/*` (`domain/fdi.ts`), `components/clinical/odontogram-tab.tsx`; `unit/fdi.test.ts`, `odontogram.test.ts`, E2E 08. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-28 Archivos clínicos

| Campo | Detalle |
|---|---|
| Objetivo | Adjuntar radiografías, estudios, fotos y consentimientos. |
| Actor | `clinical:write` para subir y archivar, `clinical:read` para ver. |
| Controles | Ficha › **Archivos**: **Subir archivo** («Archivo», «Categoría», «Descripción (opcional)»), lista paginada, abrir o descargar, **Archivar**, casilla «Mostrar archivados». |
| Reglas | Solo PDF, JPG o PNG verificados por los primeros bytes, no por la extensión. Tamaño máximo: el de Configuración (FLOW-12), con el tope del servidor `FILE_MAX_MB`; el formulario muestra ese máximo y lo valida antes de subir. Se guardan en `FILES_DIR` con nombre interno aleatorio; se descargan solo a través del backend con `nosniff` y sin caché. No se borran: se archivan. |
| Endpoints | `GET/POST /api/patients/{id}/files`, `GET …/files/{fileId}/content`, `POST …/files/{fileId}/archive`. |
| Entidades | `ClinicalFile` y el archivo en el volumen `clinical_files`; auditoría `CLINICAL_FILE_UPLOADED`, `CLINICAL_FILE_DOWNLOADED`, `CLINICAL_FILE_ARCHIVED`. |
| Errores | 415 `UNSUPPORTED_FILE`, 413 `FILE_TOO_LARGE` o `PAYLOAD_TOO_LARGE`, 422 `EMPTY_FILE`. |
| Código y pruebas | `backend/src/modules/files/*` (`domain/fileType.ts`), `components/clinical/files-tab.tsx`; `unit/fileType.test.ts`, `clinicalFiles.test.ts`, E2E 08. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |
