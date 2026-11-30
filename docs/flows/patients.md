# Pacientes

Flujos FLOW-14 a FLOW-19. Índice general en [README.md](README.md).

```mermaid
flowchart TB
  E1([Pacientes]) --> B[Buscar · FLOW-15]
  E2([Accesos rápidos: — Nuevo paciente]) --> N
  B --> N[Nuevo paciente · FLOW-14]
  B --> I[Importar CSV · FLOW-19]
  N --> D{¿Documento ya — cargado?}
  D -- Sí --> D2[Aviso con enlace — «Ver el paciente existente»]
  D -- No --> F
  B --> F[Ficha del paciente · FLOW-16]
  F --> R[Resumen: datos, mensajes, — cobertura, perfil clínico, — próximo turno, cuenta]
  F --> TT[Turnos · FLOW-20]
  F --> CL[Historia, odontograma, — archivos · FLOW-25..28]
  F --> TR[Tratamiento · FLOW-29]
  F --> PS[Prestaciones · FLOW-31]
  F --> CT[Cuenta · FLOW-32]
  R --> M[Mensajes del equipo · FLOW-17]
  F --> AR{Archivar · FLOW-18}
  AR -->|tiene turnos pendientes| AR2[Confirmar y cancelar — esos turnos]
  AR -->|sin turnos| AR3[Archivado]
  AR2 --> AR3
  AR3 -->|Reactivar| F
```

## FLOW-14 Alta y edición de paciente

| Campo | Detalle |
|---|---|
| Objetivo | Registrar los datos administrativos de una persona. |
| Actor | `patients:write` (admin y recepción). El odontólogo no da de alta pacientes. |
| Entradas | `/patients` › **Nuevo paciente**; accesos rápidos del encabezado › **Nuevo paciente** (fuera de `/patients`); diálogo de turno › **Paciente nuevo**; ficha › **Editar**. |
| Controles | Identificación: «Nombre», «Apellido», «Tipo de documento», «Número de documento», «Fecha de nacimiento» (texto dd/mm/aaaa con calendario). Contacto: «Teléfono (opcional)», casilla «Tiene WhatsApp» (marcada por defecto), «Email (opcional)», «Dirección (opcional)». **Crear paciente** o **Guardar cambios**. |
| Decisiones | Documento normalizado; si ya existe con el mismo tipo, 409 con enlace al existente. El mismo número con otro tipo no es duplicado. Al editar no se puede borrar el documento ni la fecha de nacimiento. |
| Endpoints | `POST /api/patients`, `PATCH /api/patients/{id}`. |
| Entidades | `Patient` (incluye `searchText` para la búsqueda y `phoneHasWhatsapp`), auditoría `PATIENT_CREATED` / `PATIENT_UPDATED` con los nombres de campos cambiados, sin valores. |
| Resultado | Desde los accesos rápidos abre la ficha nueva; desde el turno queda elegido en el formulario. |
| Código y pruebas | `backend/src/modules/patients/*`, `frontend/src/components/patients/patient-form-dialog.tsx`; `patients.test.ts`, E2E 03 y 12 («los accesos rápidos cargan un paciente nuevo…»). |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-15 Búsqueda y listado

| Campo | Detalle |
|---|---|
| Objetivo | Encontrar un paciente rápido. |
| Actor | `patients:read` (todos). |
| Controles | El buscador global del encabezado permite buscar con teclado y descarta resultados de sesiones anteriores; convive con acciones rápidas. `/patients`: campo «Buscar paciente» (apellido, nombre, documento o teléfono, sin importar tildes), filtro «Estado» (Activos, Archivados, Todos), tabla paginada (Paciente, Documento, Edad, Teléfono), **Importar CSV** y **Nuevo paciente** según permisos. |
| Endpoint | `GET /api/patients?q=&status=&page=&pageSize=`. |
| Entidades | `Patient` (índice trigram sobre `searchText`). |
| Código y pruebas | `patients.service.ts`, `unit/patientSearch.test.ts`, `patients.test.ts`, E2E 03. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-16 Ficha integral del paciente

| Campo | Detalle |
|---|---|
| Objetivo | Ver todo lo del paciente en un lugar, según el rol. |
| Actor | `patients:read`; cada pestaña exige su permiso. |
| Ruta y pestañas | `/patients/[id]` con **Resumen** (todos), **Turnos** (`appointments:read`), **Historia clínica**, **Odontograma**, **Archivos** (`clinical:read`, solo odontólogo), **Tratamiento** (`treatment:read`), **Prestaciones** (`services:read`), **Cuenta** (`account:read`, admin y recepción). La pestaña se puede abrir con `?tab=cuenta`, por ejemplo desde el reporte de saldos. |
| Resumen | Datos administrativos, mensajes del equipo (3 por página), cobertura (con el módulo activo), perfil clínico y alerta (solo odontólogo), próximo turno, última evolución (odontólogo), últimas prestaciones y cuenta. |
| Endpoints | `GET /api/patients/{id}` y los de cada pestaña. Un admin puro o recepción que pidan la historia por API reciben 403 aunque conozcan el ID. |
| Volver | Enlace **Pacientes** arriba de la ficha. |
| Código y pruebas | `frontend/src/app/(app)/patients/[id]/page.tsx`, `components/patients/patient-summary.tsx`; E2E 03, 05, 08. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-17 Mensajes del equipo

| Campo | Detalle |
|---|---|
| Objetivo | Dejar avisos internos sobre el paciente (no clínicos). |
| Actor | `patient-notes:write` (todos los roles). |
| Controles | Resumen › **Mensajes del equipo**: campo «Nuevo mensaje», **Enviar**, **Archivar**, casilla «Mostrar archivados», paginación de a 3. También se muestran (solo lectura) en el diálogo del turno y al registrar un cobro. |
| Endpoints | `GET/POST /api/patients/{id}/notes`, `POST …/notes/{noteId}/archive`. |
| Entidades | `PatientNote` (no se edita ni se borra), auditoría `PATIENT_NOTE_*`. |
| Código y pruebas | `backend/src/modules/patients/notes.*`, `components/patients/patient-notes.tsx`; `patientNotes.test.ts`, E2E 10. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-18 Archivar y reactivar

| Campo | Detalle |
|---|---|
| Objetivo | Sacar de la operación a un paciente sin borrar nada. |
| Actor | `patients:write`. |
| Controles | Ficha › **Archivar** / **Reactivar**. Si tiene turnos pendientes o confirmados, el diálogo los lista y pide confirmar su cancelación. |
| Reglas | Un paciente archivado conserva su historia y su cuenta; no se le registran notas ni prestaciones, pero sí se le puede cobrar la deuda. |
| Endpoints | `POST /api/patients/{id}/archive` (`cancelActiveAppointments`), `POST /api/patients/{id}/unarchive`. |
| Entidades | `Patient.archivedAt`, `Appointment.status = CANCELLED` con motivo «Paciente archivado»; auditoría. |
| Código y pruebas | `patients.service.ts`, `app/(app)/patients/archive-patient-dialog.tsx`; `patients.test.ts`, E2E 03. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-19 Importación de pacientes por CSV

| Campo | Detalle |
|---|---|
| Objetivo | Cargar pacientes existentes desde una planilla. |
| Actor | `patients:write`. |
| Controles | `/patients/import`: **Bajar plantilla**, «Archivo CSV de pacientes», vista previa por fila (Fila, Paciente, Documento, Nacimiento, Estado), **Importar N pacientes**, **Ver pacientes**. |
| Formato | Columnas `nombre;apellido;tipo_documento;documento;fecha_nacimiento;telefono;email;direccion`, separador `;` o `,`, fechas dd/mm/aaaa o aaaa-mm-dd, hasta 2.000 filas y 1 MB de texto. |
| Decisiones | Por fila: faltan datos obligatorios, fecha inválida, documento repetido dentro del archivo (se marca la segunda aparición) o ya cargado en el sistema. El parser rechaza encabezados repetidos, comillas o columnas ambiguas. El límite JSON de 2 MB se aplica solo a importación; el resto conserva 100 KB. Solo se importan las filas válidas; las demás se informan. |
| Endpoints | `GET /api/patient-imports/template`, `POST /api/patient-imports/preview`, `POST /api/patient-imports`. |
| Entidades | `Patient` (WhatsApp marcado por defecto), auditoría `PATIENTS_IMPORTED` con cantidades. |
| Código y pruebas | `backend/src/modules/patients/import.*`, `domain/csv.ts`; `unit/patientCsv.test.ts`, `patientImport.test.ts`, E2E 12. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |
