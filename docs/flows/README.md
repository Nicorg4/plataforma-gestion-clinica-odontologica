# Flujos de la aplicación

Inventario de todas las pantallas, acciones de negocio y procesos en segundo plano del Sistema de Gestión Odontológica, con su trazabilidad hacia el código y las pruebas.

Adaptado de [52c593b](https://github.com/waterzone1/sistema-gestion-odontologica/commit/52c593bc30c9284bcc1e85e86f38572c0e935abc), de Baltasar Turanza. Describe el conjunto de aplicación `93f0ddb00085f49c19bd2d9280ea661d16765f79` del repositorio destino y las adaptaciones de esta rama. Las observaciones históricas del original no acreditan pruebas de esta versión.

## Cómo leer este documento

Cada flujo tiene un identificador estable `FLOW-NN`. El detalle completo está en el archivo de su área; esta página es el índice, el mapa general y la matriz de permisos.

| Área | Archivo | Flujos |
|---|---|---|
| Acceso, sesión y ayuda | [access.md](access.md) | FLOW-01 a FLOW-06 |
| Administración y ajustes | [administration.md](administration.md) | FLOW-07 a FLOW-13 |
| Pacientes | [patients.md](patients.md) | FLOW-14 a FLOW-19 |
| Agenda y turnos | [agenda.md](agenda.md) | FLOW-20 a FLOW-24 |
| Atención clínica | [clinical.md](clinical.md) | FLOW-25 a FLOW-28 |
| Tratamiento, prestaciones y cobros | [billing.md](billing.md) | FLOW-29 a FLOW-33 |
| Coberturas y liquidaciones | [coverages.md](coverages.md) | FLOW-34 a FLOW-37 |
| Recordatorios y reportes | [reminders-reports.md](reminders-reports.md) | FLOW-38 a FLOW-39 |
| Operación: auditoría, backups y conexión | [operations.md](operations.md) | FLOW-40 a FLOW-44 |

### Alcance de la evidencia

El inventario y las referencias a pruebas son trazabilidad de diseño. La ejecución automática se acredita por SHA en los controles de la rama y no equivale a una revisión humana. El [plan manual](../demo/manual-test-plan.md) comienza sin resultados heredados del original. La instalación completa en Ubuntu nuevo sigue pendiente.

## Mapa general

La navegación depende de los permisos efectivos de la sesión (unión de los roles del usuario). El menú lateral, los accesos rápidos del encabezado y la ayuda se arman en el frontend a partir de esos permisos, pero el backend vuelve a verificar cada pedido.

```mermaid
flowchart TB
  subgraph Entrada
    A0([Navegador]) --> A1{¿Instalación — configurada?}
    A1 -- No --> A2[/setup · FLOW-01/]
    A1 -- Sí --> A3[/login · FLOW-02/]
    A2 --> A5
    A3 --> A4{¿Clave temporal?}
    A4 -- Sí --> A6[/cambiar-clave · FLOW-03/]
    A6 --> A5
    A4 -- No --> A5[Pantalla de inicio elegida — por el usuario · FLOW-06]
  end
  A5 --> T[Recorrido de bienvenida — y por pantalla · FLOW-04]
  A5 --> N{Menú según permisos}
  N --> P[Pacientes — FLOW-14..19]
  N --> G[Agenda — FLOW-20..24]
  N --> C[Caja — FLOW-33]
  N --> R[Recordatorios — FLOW-38]
  N --> RP[Reportes — FLOW-39]
  N --> PR[Profesionales — FLOW-09..10]
  N --> AD[Administración: — usuarios, sedes, prácticas, — auditoría, backups]
  N --> CV[Coberturas y liquidaciones — solo con el módulo activo — FLOW-34..37]
  N --> CF[Configuración — FLOW-06, FLOW-12, FLOW-13]
  P --> F[Ficha del paciente: — resumen, turnos, historia, — odontograma, archivos, — tratamiento, prestaciones, cuenta]
  F --> CL[Clínica — FLOW-25..28, solo odontólogo]
  F --> TB[Tratamiento y cobro — FLOW-29..32]
  G --> F
  G --> CI[Cierre del turno atendido — FLOW-24]
  CI --> TB
```

### Cómo se conectan los módulos

```mermaid
flowchart TB
  pac[Pacientes] --> tur[Turnos]
  prof[Profesionales y — disponibilidad] --> tur
  prac[Catálogo de prácticas] --> tur
  tur -->|atendido| cie[Cierre administrativo]
  tur -->|nota vinculada| his[Historia clínica]
  plan[Plan de tratamiento] -->|ítem realizado| pres[Prestaciones]
  cie -->|registrar prestación| pres
  cie -->|sesión de tratamiento| plan
  cob[Cobertura del paciente — y convenio] -->|coseguro y monto cubierto| pres
  pres --> cta[Cuenta del paciente: — saldo derivado]
  pag[Cobros] --> cta
  pag --> caja[Caja del día]
  pres -->|monto a cargo de la cobertura| liq[Liquidaciones]
  tur --> rec[Recordatorios]
  pres --> rep[Reportes]
  pag --> rep
  tur --> rep
  todo[(Todas las escrituras)] --> aud[Auditoría]
  bk[Backups] -.copia.-> base[(PostgreSQL y archivos)]
```

## Inventario

| ID | Flujo | Actor (permiso efectivo) | Pantalla o proceso | Evidencia |
|---|---|---|---|---|
| FLOW-01 | Instalación inicial con código de un solo uso | Persona que instala (sin sesión) | `/setup` | Verificado por código (`setup.test.ts`, E2E 01) |
| FLOW-02 | Ingreso y límite de intentos | Cualquier usuario | `/login` | Verificado por código (`auth.test.ts`, E2E 01) |
| FLOW-03 | Clave temporal y cambio obligatorio | Usuario creado o restablecido por un admin | `/cambiar-clave` | Verificado por código (`users.test.ts`, E2E 01) |
| FLOW-04 | Recorrido de bienvenida y recorridos por pantalla | Cualquier usuario | Todas las pantallas, entrada Ayuda del menú | Cobertura: guided-tour.test.tsx, E2E 01 y 13 |
| FLOW-05 | Sesión vencida, inactividad y salida | Cualquier usuario | Encabezado (Salir), cualquier pedido | Verificado por código (`auth.test.ts`, `organizationSettings.test.ts`) |
| FLOW-06 | Preferencias del usuario | Cualquier usuario | `/settings` | Verificado por código (`auth.test.ts`, E2E 10) |
| FLOW-07 | Usuarios, roles múltiples y sedes | `users:manage` (admin) | `/admin/users` | Verificado por código (`users.test.ts`, `rbac.test.ts`, E2E 01) |
| FLOW-08 | Sedes | `branches:manage` (admin) | `/admin/branches` | Verificado por código (`branches.test.ts`) |
| FLOW-09 | Profesionales: perfil, color y prácticas | `professionals:manage` (admin y recepción) | `/professionals`, `/professionals/[id]` | Verificado por código (`professionals.test.ts`, E2E 07) |
| FLOW-10 | Horario semanal y excepciones | `availability:manage` (admin y recepción) | `/professionals/[id]` | Verificado por código (`availability.test.ts`, E2E 07) |
| FLOW-11 | Catálogo de prácticas | `practices:manage` (admin y recepción) | `/admin/practices` | Verificado por código (`practices.test.ts`, E2E 02) |
| FLOW-12 | Ajustes del consultorio | `organization:manage`, `appointments:manage`, `backups:manage` según la sección | `/settings`, `/admin/backups` | Verificado por código (`organizationSettings.test.ts`) |
| FLOW-13 | Módulo de coberturas y liquidaciones | `organization:manage` (admin) | `/settings` | Verificado por código (`coverages.test.ts`, E2E 11) |
| FLOW-14 | Alta y edición de paciente | `patients:write` (admin y recepción) | `/patients`, ficha, accesos rápidos | Verificado por código (`patients.test.ts`, E2E 03, E2E 12) |
| FLOW-15 | Búsqueda y listado de pacientes | `patients:read` (todos) | `/patients` y búsqueda global | Verificado por código (`patients.test.ts`, `search-onboarding.test.tsx`, E2E 03 y 13) |
| FLOW-16 | Ficha integral del paciente | `patients:read` y permisos por pestaña | `/patients/[id]` | Verificado por código (E2E 03, 05, 08) |
| FLOW-17 | Mensajes del equipo sobre el paciente | `patient-notes:write` (todos los roles) | Ficha › Resumen, turno, cobro | Verificado por código (`patientNotes.test.ts`, E2E 10) |
| FLOW-18 | Archivar y reactivar paciente | `patients:write` | Ficha › Archivar / Reactivar | Verificado por código (`patients.test.ts`, E2E 03) |
| FLOW-19 | Importación de pacientes por CSV | `patients:write` | `/patients/import` | Verificado por código (`patientImport.test.ts`, E2E 12) |
| FLOW-20 | Dar un turno | `appointments:manage` (admin y recepción) | `/agenda`, ficha › Turnos, accesos rápidos | Verificado por código (`appointments.test.ts`, `availability.test.ts`, E2E 04, 07) |
| FLOW-21 | Estados del turno | `appointments:manage` o `appointments:attend` | Diálogo del turno | Verificado por código (`appointments.test.ts`, E2E 04, 05) |
| FLOW-22 | Reprogramar o cambiar de profesional | `appointments:manage` | Diálogo del turno, arrastre en la grilla | Verificado por código (`appointments.test.ts`, `availability.test.ts`, E2E 07) |
| FLOW-23 | Reactivar un turno cancelado o ausente | `appointments:manage` | Diálogo del turno | Verificado por código (`appointments.test.ts`, E2E 10) |
| FLOW-24 | Cierre administrativo del turno atendido | `services:write` (admin y recepción) | Diálogo del turno, Inicio › Pendientes de facturar | Verificado por código (`appointmentClosure.test.ts`, E2E 10) |
| FLOW-25 | Historia clínica y correcciones | `clinical:read/write` (odontólogo) | Ficha › Historia | Verificado por código (`clinical.test.ts`, E2E 05) |
| FLOW-26 | Perfil clínico y alertas | `clinical:read/write` | Ficha › Resumen (tarjeta Perfil clínico) | Verificado por código (`clinical.test.ts`, E2E 08) |
| FLOW-27 | Odontograma | `clinical:read/write` | Ficha › Odontograma | Verificado por código (`odontogram.test.ts`, E2E 08) |
| FLOW-28 | Archivos clínicos | `clinical:read/write` | Ficha › Archivos | Verificado por código (`clinicalFiles.test.ts`, E2E 08) |
| FLOW-29 | Plan de tratamiento y presupuesto | `treatment:write` (odontólogo), `treatment:price` (admin y recepción) | Ficha › Tratamiento | Verificado por código (`treatment.test.ts`, E2E 09) |
| FLOW-30 | Ejecución clínica de los ítems | `treatment:write`, `treatment:cancel` | Ficha › Tratamiento | Verificado por código (`treatment.test.ts`, E2E 09) |
| FLOW-31 | Registrar, ajustar y anular prestaciones | `services:write`, `services:price`, `services:void` | Ficha › Prestaciones, cierre del turno, tratamiento | Verificado por código (`billing.test.ts`, `treatment.test.ts`, E2E 06, 09) |
| FLOW-32 | Cobros, saldo a favor y anulaciones | `payments:create`, `payments:void` | Ficha › Cuenta › Registrar pago | Verificado por código (`billing.test.ts`, E2E 06, 10) |
| FLOW-33 | Caja del día y cotización del dólar | `account:read`, `exchange-rate:manage` | `/cash`, `/settings` | Verificado por código (`cash.test.ts`, E2E 10) |
| FLOW-34 | Coberturas, planes y convenios | `coverages:manage` (admin y recepción, módulo activo) | `/coverages` | Verificado por código (`coverages.test.ts`, E2E 11) |
| FLOW-35 | Cobertura del paciente | `patients:write` (módulo activo) | Ficha › Resumen (tarjeta Cobertura) | Verificado por código (`coverages.test.ts`, E2E 11) |
| FLOW-36 | Prestación con cobertura, coseguro y autorización | `services:write` (módulo activo) | Ficha › Prestaciones | Verificado por código (`coverages.test.ts`, E2E 11) |
| FLOW-37 | Liquidación a la cobertura | `liquidations:manage` (admin y recepción, módulo activo) | `/liquidations`, `/liquidations/[id]` | Verificado por código (`liquidations.test.ts`, E2E 11) |
| FLOW-38 | Recordatorios por WhatsApp o llamada | `appointments:manage` | `/reminders` | Verificado por código (`reminders.test.ts`, E2E 12) |
| FLOW-39 | Reportes y exportación CSV | `reports:read` (admin y recepción) | `/reports` | Verificado por código (`reports.test.ts`, E2E 12) |
| FLOW-40 | Auditoría | `audit:read` (admin) | `/admin/audit` | Verificado por código (`audit.test.ts`, `auditLog.test.ts`, E2E 11) |
| FLOW-41 | Backups manuales y automáticos | `backups:manage` (admin), proceso del backend | `/admin/backups`, programador | Verificado por código (`backups.test.ts`, E2E 11) |
| FLOW-42 | Restauración y modo mantenimiento | `backups:manage` | `/admin/backups` › Restaurar | Verificado por código (`backups.test.ts` en la CI, E2E 11) |
| FLOW-43 | Indicador de conexión y estado del servicio | Cualquier usuario | Pie del menú, `/api/health` | Verificado por código (`health.test.ts`, `api-status.test.tsx`) |
| FLOW-44 | Rechazo de accesos no autorizados por API | Roles sin permiso, sin sesión, otra sede | Cualquier endpoint | Verificado por código (`rbac.test.ts`, `csrf.test.ts`, `isolation.test.ts`, E2E 01 y 05) |

### Exclusiones justificadas

| Elemento | Motivo |
|---|---|
| `/` (`frontend/src/app/page.tsx`) | Solo redirige a `/setup`, `/login`, `/cambiar-clave` o a la pantalla de inicio; no tiene interacción propia. Se describe dentro de FLOW-01 y FLOW-02. |
| Swagger en `/api/docs` | Documentación técnica de la API, no es un flujo de usuario. |
| Mercado Pago, ARCA, WireGuard | No hay integración implementada: Mercado Pago es solo un medio de pago con referencia manual (FLOW-32). |

## Permisos efectivos por rol

Fuente: `backend/src/modules/users/domain/permissions.ts`. Un usuario con varios roles tiene la unión de los permisos. Con el módulo de coberturas apagado, la sesión pierde `coverages:manage` y `liquidations:manage` aunque el rol los tenga (`withModules`).

| Permiso | Admin | Odontólogo | Recepción |
|---|:-:|:-:|:-:|
| `users:manage`, `branches:manage`, `audit:read`, `backups:manage`, `organization:manage`, `billing:void-any-day`, `appointments:override` | ✔ | | |
| `professionals:manage`, `availability:manage`, `practices:manage`, `patients:write`, `appointments:manage`, `services:write`, `services:price`, `services:void`, `account:read`, `payments:create`, `payments:void`, `exchange-rate:manage`, `coverages:manage`, `liquidations:manage`, `reports:read`, `treatment:price` | ✔ | | ✔ |
| `clinical:read`, `clinical:write`, `treatment:write` | | ✔ | |
| `professionals:read`, `patients:read`, `practices:read`, `appointments:read`, `appointments:attend`, `services:read`, `treatment:read`, `treatment:cancel`, `patient-notes:write` | ✔ | ✔ | ✔ |

Reglas que no salen solo de la tabla:

- **Sede:** quien no es admin solo ve turnos de sus sedes (`visibleWhere` en `appointments.service.ts`). El filtro `branchId` de la consulta se combina con esa restricción en lugar de reemplazarla.
- **Odontólogo:** sin `appointments:manage`, solo ve sus propios turnos.
- **Importes:** el odontólogo no recibe importes (precio, pagos, totales del plan); recepción no recibe piezas, superficies ni notas clínicas del plan.
- **Anulaciones:** recepción anula prestaciones y pagos solo del mismo día; el admin, siempre (`billing:void-any-day`).

## Máquinas de estados principales

Los diagramas de estados de turnos, planes, ítems, liquidaciones, recordatorios y backups están junto a sus flujos:

- Turno: [agenda.md](agenda.md#estados-del-turno)
- Plan e ítems de tratamiento: [billing.md](billing.md#estados-del-plan-y-de-los-ítems)
- Liquidación e ítems: [coverages.md](coverages.md#estados-de-la-liquidación)
- Recordatorio: [reminders-reports.md](reminders-reports.md#estados-del-recordatorio)
- Backup: [operations.md](operations.md#estados-del-backup)

## Secuencias de extremo a extremo

- Atención completa (recepción → odontólogo → recepción): [billing.md](billing.md#secuencia-atención-y-cobro)
- Pedido autenticado a través del proxy: [../c4/guide.md](../c4/guide.md#recorrido-de-una-solicitud)

## Regresiones relevantes

Los siguientes comportamientos tienen regresiones en el destino; no son reproducciones manuales nuevas realizadas al escribir esta guía.

| Hallazgo | Comportamiento observado antes | Comportamiento esperado y actual | Evidencia |
|---|---|---|---|
| `listAppointments` con `branchId` | Un usuario sin acceso a una sede podía listar sus turnos pidiendo `GET /api/appointments?branchId=<otra sede>`: el filtro reemplazaba la restricción de sede. | El filtro se combina con la restricción (`AND`); el resultado es vacío. | `appointments.test.ts` › «recepcion ve solo las sedes donde trabaja» |
| Límite de intentos y espacios | La clave del limitador usaba el usuario en minúsculas pero sin `trim`; `" ADMIN "` contaba aparte de `admin` aunque el login sí aplica `trim`. | El limitador normaliza igual que el login. | `auth.test.ts` › «frena la fuerza bruta…» |
| Precio de un plan aceptado | `priceItem` cambiaba el precio acordado de un plan `ACCEPTED` sin pedir una nueva aceptación. | Cambiar efectivamente un precio acordado de un plan aceptado lo vuelve a `DRAFT` (un importe normalizado equivalente conserva la aceptación) y la auditoría lo indica. | `treatment.test.ts` › «recepcion cotiza y registra la aceptacion…» |
| Empate en el odontograma | Dos hallazgos con el mismo `createdAt` podían ordenarse distinto según el orden de llegada. | Se desempata por identificador. | `fdi.test.ts` › «con la misma hora gana el registrado despues…» |
| Logout fallido | `useLogout` borraba el estado local aunque el pedido fallara, dejando la sesión viva en el servidor. | Solo se borra si el servidor confirma o responde 401; si no, se muestra un aviso. | `frontend/test/session-isolation.test.tsx` y `login.test.tsx` |
| Documentación C4 y README | Mostraban integraciones no implementadas y un mecanismo de backup que no existe (`node-cron`). | Corregido en [../c4/guide.md](../c4/guide.md) y los `.puml`. | Este documento y la guía C4 |
