# Administración y ajustes

Flujos FLOW-07 a FLOW-13. Índice general en [README.md](README.md).

```mermaid
flowchart TB
  A([Admin]) --> U[Usuarios · FLOW-07]
  A --> S[Sedes · FLOW-08]
  A --> M[Módulos · FLOW-13]
  A --> AJ[Ajustes del consultorio: — datos, archivos, sesiones · FLOW-12]
  A --> BK[Ajustes de backup · FLOW-12]
  R([Recepción]) --> P[Profesionales · FLOW-09]
  R --> H[Horarios y excepciones · FLOW-10]
  R --> C[Prácticas · FLOW-11]
  R --> RC[Ajustes de recordatorios · FLOW-12]
  A --> P
  A --> H
  A --> C
  A --> RC
  U -->|rol Odontólogo + matrícula| P
  P --> H
  H -->|habilita turnos| AG[Agenda · FLOW-20]
  C -->|precio y duración| AG
  M -->|cambia permisos de la sesión| NAV[Menú y API de coberturas]
```

## FLOW-07 Usuarios, roles múltiples y sedes

| Campo | Detalle |
|---|---|
| Objetivo | Dar acceso individual a cada persona del consultorio con los roles que le corresponden. |
| Actor y permisos | `users:manage` (admin). |
| Pantalla y controles | `/admin/users`: tabla (Nombre, Roles, Sedes, Estado, Acciones). **Nuevo usuario** abre el diálogo con «Nombre y apellido», «Usuario», «Contraseña temporal», roles (casillas) y sedes (casillas); si se marca Odontólogo, pide «Matrícula». Acciones por fila: **Editar**, **Restablecer clave**, **Cerrar sesiones**, **Dar de baja** / **Reactivar**. |
| Decisiones | Odontólogo y recepción necesitan al menos una sede; un admin puro no. No se puede dejar el sistema sin administradores, ni siquiera si dos administradores se quitan el rol o se dan de baja entre sí al mismo tiempo: la verificación bloquea la fila de la organización y las dos operaciones se resuelven una después de la otra. El bloqueo de organización usa `FOR NO KEY UPDATE`, compatible con las claves foráneas. Un usuario puede combinar roles: los permisos son la unión. |
| Endpoints | `GET/POST /api/users`, `GET/PATCH /api/users/{id}`, `POST /api/users/{id}/reset-password`, `/deactivate`, `/activate`, `/revoke-sessions`; `PUT /api/professionals/{userId}` para la matrícula. Todos `users:manage` salvo el perfil (`professionals:manage`). |
| Entidades | `User`, `UserRole`, `UserBranch`, `ProfessionalProfile`, `Session`; auditoría `USER_*`. |
| Estados | Usuario: activo con clave temporal → activo → de baja → activo. |
| Resultado | El nuevo usuario entra con su clave temporal (FLOW-03). Un cambio de roles rige en el siguiente pedido de sus sesiones abiertas. |
| Errores | Usuario repetido (sin distinguir mayúsculas), clave débil, sedes inexistentes, 409 `LAST_ADMIN`. |
| Código y pruebas | `backend/src/modules/users/*`, `frontend/src/app/(app)/admin/users/*`; `users.test.ts`, `adminRules.test.ts`, `rbac.test.ts`, E2E 01 y 02. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-08 Sedes

| Campo | Detalle |
|---|---|
| Objetivo | Registrar las sedes donde se atiende. |
| Actor | `branches:manage` (admin). Todos pueden listarlas. |
| Pantalla y controles | `/admin/branches`: **Nueva sede**, **Editar**, activar o desactivar; campos «Nombre», «Dirección (opcional)», «Teléfono (opcional)». |
| Endpoints | `GET/POST /api/branches`, `PATCH /api/branches/{id}`. |
| Entidades | `Branch`, auditoría `BRANCH_*`. |
| Restricciones | Las sedes no se borran: se desactivan. No se desactiva la única sede activa (409 `LAST_BRANCH`) ni una sede con turnos pendientes desde ahora (409 `BRANCH_HAS_APPOINTMENTS`): esos turnos dejarían de verse en la agenda, así que primero se reprograman en otra sede o se cancelan. Un profesional no puede atender en dos sedes a la vez (lo impide la restricción de superposición de turnos). |
| Código y pruebas | `backend/src/modules/branches/*`; `branches.test.ts`. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-09 Profesionales: perfil, color y prácticas

| Campo | Detalle |
|---|---|
| Objetivo | Mantener los datos del profesional que usa la agenda. |
| Actor | `professionals:manage` (admin y recepción). |
| Pantalla y controles | `/professionals` (lista con matrícula) › `/professionals/[id]` con pestañas: datos («Matrícula», «Teléfono», «Email», «Color en la agenda»), prácticas que realiza («Todas las prácticas» o selección), horario y excepciones (FLOW-10). |
| Decisiones | Si un profesional tiene prácticas marcadas, un turno con otra práctica pide confirmación (advertencia auditada, FLOW-20). Sin prácticas marcadas, hace todas. |
| Endpoints | `GET /api/professionals`, `PUT /api/professionals/{userId}`. |
| Entidades | `ProfessionalProfile`, `ProfessionalPractice`, auditoría `PROFESSIONAL_SAVED`. |
| Código y pruebas | `backend/src/modules/professionals/*`, `frontend/src/app/(app)/professionals/*`; `professionals.test.ts`, `availability.test.ts`, E2E 07. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-10 Horario semanal y excepciones

| Campo | Detalle |
|---|---|
| Objetivo | Definir cuándo atiende cada profesional y registrar ausencias. |
| Actor | `availability:manage` (admin y recepción). |
| Pantalla y controles | Ficha del profesional: editor de horario por día (**Agregar franja**, quitar, sede y horas; «No atiende»), **Guardar**. Excepciones: **Nueva excepción** con «Tipo» (bloqueo, vacaciones, ausencia, horario extraordinario), «Sede», «Desde (fecha)», «Desde (hora)», «Hasta (fecha)», «Hasta (hora)», «Motivo»; **Dejar sin efecto**. |
| Decisiones | Al cargar una excepción que pisa turnos, avisa «Hay turnos dentro de ese período» y los lista: no los cancela. Las franjas de un mismo día no se superponen aunque sean de sedes distintas. |
| Endpoints | `GET /api/professionals/{id}/availability`, `PUT /api/professionals/{id}/availability/rules`, `POST /api/professionals/{id}/exceptions`, `POST …/exceptions/{exceptionId}/revoke`, `GET /api/availability` (franjas para la agenda). |
| Entidades | `AvailabilityRule`, `AvailabilityException`; auditoría `AVAILABILITY_*`. |
| Resultado | La agenda muestra franjas disponibles sombreadas, bloqueos rayados y avisos en la fila «Avisos». |
| Código y pruebas | `backend/src/modules/availability/*` (reglas puras en `domain/availability.ts`); `unit/availability.test.ts`, `availability.test.ts`, E2E 07. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-11 Catálogo de prácticas

| Campo | Detalle |
|---|---|
| Objetivo | Mantener las prácticas con su código, duración y precio de lista. |
| Actor | `practices:manage` (admin y recepción). El odontólogo solo consulta. |
| Pantalla y controles | `/admin/practices`: **Nueva práctica**, **Editar**, activar o desactivar; «Código», «Nombre», «Duración (minutos)», «Precio (ARS)». |
| Reglas | Cambiar el precio no altera prestaciones ya registradas: cada prestación congela el precio del catálogo al registrarse. |
| Endpoints | `GET/POST /api/practices`, `PATCH /api/practices/{id}`. |
| Entidades | `Practice`, auditoría `PRACTICE_*`. |
| Código y pruebas | `backend/src/modules/practices/*`; `practices.test.ts`, E2E 02, E2E 10 (el odontólogo no crea prácticas). |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-12 Ajustes del consultorio

| Campo | Detalle |
|---|---|
| Objetivo | Configurar sin tocar el servidor lo que cambia por consultorio. |
| Actor y permisos por sección | Datos (nombre y zona horaria), archivos y sesiones: `organization:manage` (admin). Recordatorios: `appointments:manage` (admin y recepción). Backups: `backups:manage` (admin). Todos los usuarios pueden leer los ajustes. |
| Pantalla y controles | `/settings`: **Consultorio: datos** («Nombre del consultorio», «Zona horaria»); **Consultorio: recordatorios** («Generar los avisos» 1 a 3 días antes, «Mensaje» con variables `{nombre}`, `{fecha}`, `{hora}`, `{profesional}`, `{sede}`, `{consultorio}` y la vista «Así lo recibe el paciente»); **Consultorio: archivos y sesiones** («Tamaño máximo de archivo clínico (MB)», «Cerrar la sesión tras»). `/admin/backups` › **Backup automático**: «Frecuencia» (cada 6 h, cada 12 h, diario, semanal), «Hora» o «A partir de las», «Día», «Diarios», «Semanales», «Manuales», «Pausar el backup automático». Cada tarjeta tiene **Guardar** y **Descartar cambios**. |
| Decisiones | Los formularios conservan borradores al refrescar otra sección; si cambia externamente la misma sección, avisan y bloquean la sobrescritura hasta cargar lo actual. El tamaño de archivo no puede superar el tope del servidor (`FILE_MAX_MB`). El mensaje solo admite las variables conocidas. La zona horaria se valida con `Intl`. |
| Endpoints | `GET /api/organization` (sesión), `PATCH /api/organization` (`organization:manage`), `PUT /api/organization/settings` (sesión + permiso por sección, 403 si falta). |
| Entidades | `Organization.name`, `Organization.timezone`, `Organization.settings` (jsonb); auditoría `ORGANIZATION_UPDATED` y `ORGANIZATION_SETTINGS_UPDATED`. |
| Efectos | Recordatorios: día por defecto de la bandeja y texto de los avisos nuevos (FLOW-38). Archivos: límite al subir (FLOW-28). Sesiones: corte por inactividad (FLOW-05). Backups: programador y retención (FLOW-41). |
| Errores | 400 variables desconocidas o datos inválidos; 422 `FILE_LIMIT_TOO_HIGH`; 403 por sección. |
| Código y pruebas | `backend/src/modules/organizations/*` (`domain/settings.ts`), `frontend/src/components/settings/organization-settings.tsx`, `components/backups/backup-settings.tsx`; `organizationSettings.test.ts`, `unit/reminderMessage.test.ts`, `unit/backupRetention.test.ts`, `frontend/test/csv.test.ts y frontend/test/guided-tour.test.tsx`. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-13 Módulo de coberturas y liquidaciones

| Campo | Detalle |
|---|---|
| Objetivo | Activar solo si el consultorio trabaja con obras sociales o prepagas. |
| Actor | `organization:manage` (admin). |
| Pantalla y controles | `/settings` › **Consultorio: módulos** › casilla «Coberturas y liquidaciones». |
| Decisiones | Apagado (valor por defecto de una instalación nueva): la sesión pierde `coverages:manage` y `liquidations:manage`, desaparecen los menús Coberturas y Liquidaciones y la tarjeta Cobertura de la ficha; la API responde 403 `MODULE_DISABLED` en `/api/coverages`, `/api/liquidations` y las rutas de cobertura del paciente; las prestaciones nuevas se cobran completas al paciente. Los datos ya cargados se conservan; la migración mantiene el módulo activo en instalaciones existentes para preservar compatibilidad. |
| Endpoints | `PUT /api/organization/modules`. |
| Entidades | `Organization.coveragesEnabled`, auditoría `ORGANIZATION_MODULES_UPDATED`. |
| Código y pruebas | `backend/src/modules/users/domain/permissions.ts` (`withModules`), `middleware/access.ts` (`requireModule`); `coverages.test.ts` («apagado oculta y rechaza…»), E2E 11. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |
