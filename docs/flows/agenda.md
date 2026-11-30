# Agenda y turnos

Flujos FLOW-20 a FLOW-24. Índice general en [README.md](README.md).

## Estados del turno

El estado del turno y su cierre administrativo son dos dimensiones distintas: un turno `ATTENDED` puede estar pendiente de cerrar (sin prestación ni cierre) o cerrado por una de tres vías.

```mermaid
stateDiagram-v2
  direction LR
  [*] --> SCHEDULED: Crear turno
  SCHEDULED --> CONFIRMED: Confirmar — (o confirmar el recordatorio)
  SCHEDULED --> ATTENDED: Marcar atendido
  CONFIRMED --> ATTENDED: Marcar atendido
  SCHEDULED --> NO_SHOW: Marcar ausente
  CONFIRMED --> NO_SHOW: Marcar ausente
  SCHEDULED --> CANCELLED: Cancelar con motivo
  CONFIRMED --> CANCELLED: Cancelar con motivo
  CONFIRMED --> SCHEDULED: Reprogramar — (vuelve a pendiente)
  NO_SHOW --> SCHEDULED: Reactivar
  CANCELLED --> SCHEDULED: Reactivar
  ATTENDED --> [*]
```

```mermaid
stateDiagram-v2
  direction LR
  state "Atendido" as A {
    [*] --> PENDING: sin prestación — ni cierre
    PENDING --> SERVICE: Registrar prestación
    PENDING --> TREATMENT_SESSION: Sesión de tratamiento
    PENDING --> NO_CHARGE: Sin cargo con motivo
  }
```

Los turnos `CANCELLED` y `NO_SHOW` liberan el horario: la restricción `EXCLUDE` de PostgreSQL solo considera los demás estados (migración `20261028010000_ausente_libera_horario`).

## Flujo de agenda

```mermaid
flowchart TB
  A([Agenda / Ficha › Turnos / — Accesos rápidos]) --> B[Nuevo turno: paciente, sede, — profesional, práctica, fecha, — hora, duración]
  B --> C{¿El profesional está de — vacaciones, ausente o bloqueado?}
  C -- Sí --> C1{¿Es admin?}
  C1 -- No --> C2[Rechazado: — fuera de disponibilidad]
  C1 -- Sí --> C3[Override con motivo, — auditado]
  C -- No --> D{¿Fuera de horario o práctica — no habilitada?}
  D -- Sí --> D1[Advertencia: — «Dar el turno igual»]
  D -- No --> E
  D1 --> E{¿Se pisa con otro turno — vigente del profesional?}
  C3 --> E
  E -- Sí --> E1[Rechazado: indica el horario — del turno con el que choca]
  E -- No --> F[Turno pendiente]
  F --> G[Confirmar / Reprogramar / — Cancelar / Ausente]
  F --> H[Marcar atendido — antes de hora solo advierte]
  H --> I[Pendiente de cerrar — en Inicio · FLOW-24]
```

## FLOW-20 Dar un turno

| Campo | Detalle |
|---|---|
| Objetivo | Reservar un horario de un profesional para un paciente. |
| Actor | `appointments:manage` (admin y recepción). Override: `appointments:override` (admin). |
| Entradas | `/agenda` › **Nuevo turno** o seleccionando un horario libre en la grilla; ficha › Turnos › **Nuevo turno** (paciente fijo); accesos rápidos › **Nuevo turno** (fuera de la agenda y de las fichas). |
| Controles | Diálogo «Nuevo turno»: «Paciente» (buscador) o **Paciente nuevo**, «Sede», «Profesional», «Práctica» (propone la duración), «Fecha» (calendario), «Hora», «Duración (minutos)», «Notas administrativas»; si hay advertencias, casilla «Dar el turno igual»; si hay bloqueo y es admin, «Dar el turno igual aunque el profesional no atienda» con motivo. **Crear turno**. |
| Decisiones | Ver diagrama. El profesional tiene que atender en la sede elegida; un turno no cruza la medianoche; dos pedidos simultáneos al mismo horario: solo uno se crea y el otro recibe 409 con el turno que lo pisa (si Prisma devuelve P2034, se reintenta toda la transacción, con un máximo de tres intentos). |
| Endpoints | `POST /api/appointments`; `GET /api/availability` para las franjas. |
| Entidades | `Appointment`, auditoría `APPOINTMENT_CREATED`, `APPOINTMENT_WARNINGS_ACCEPTED` o `APPOINTMENT_AVAILABILITY_OVERRIDE`. |
| Errores | 422 `OUTSIDE_AVAILABILITY`, 422 `SCHEDULE_WARNINGS`, 409 `APPOINTMENT_CONFLICT`, 403 `FORBIDDEN_BRANCH`. |
| Código y pruebas | `backend/src/modules/appointments/appointments.service.ts` (`createAppointment`, `checkAvailability`, `conflictError`), `components/appointments/appointment-form-dialog.tsx`; `appointments.test.ts`, `availability.test.ts`, E2E 04 («el sistema no deja crear un turno que se pisa…») y 07. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-21 Estados del turno

| Campo | Detalle |
|---|---|
| Objetivo | Registrar qué pasó con el turno. |
| Actor | Confirmar y cancelar: `appointments:manage`. Atendido y ausente: `appointments:attend` (el odontólogo solo en sus turnos). |
| Controles | Diálogo del turno (clic en la grilla o en la ficha): **Confirmar**, **Marcar atendido**, **Marcar ausente**, **Cancelar turno** («Motivo de la cancelación»), **Editar o reprogramar**. Antes de la hora, atendido y ausente piden confirmación y **Volver**. Inicio de recepción: «Para confirmar mañana» con **Confirmar**. |
| Endpoints | `POST /api/appointments/{id}/status`. |
| Entidades | `Appointment.status`, `cancellationReason`; auditoría `APPOINTMENT_STATUS_CHANGED`. |
| Errores | 409 transición inválida (atendido, ausente y cancelado son finales salvo reactivar). |
| Código y pruebas | `domain/status.ts`, `appointment-dialog.tsx`; `unit/appointmentRules.test.ts`, `appointments.test.ts`, E2E 04 y 05. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-22 Reprogramar o cambiar de profesional

| Campo | Detalle |
|---|---|
| Objetivo | Mover un turno pendiente o confirmado. |
| Actor | `appointments:manage`. |
| Controles | Diálogo **Editar o reprogramar**, o arrastrar el turno en la grilla (diálogo «Reprogramar turno» con **Reprogramar** o **Reprogramar igual**). |
| Decisiones | Un confirmado que cambia de horario vuelve a pendiente. La advertencia de práctica solo se vuelve a evaluar si cambia la práctica o el profesional. Los ausentes y cancelados no bloquean el horario. |
| Endpoint | `PATCH /api/appointments/{id}`. |
| Entidades | `Appointment`; auditoría `APPOINTMENT_UPDATED` con campos cambiados y `reprogramado`. Si el turno tenía recordatorio de otro día, ese aviso queda descartado (FLOW-38). |
| Código y pruebas | `updateAppointment`; `appointments.test.ts` («un turno ausente libera el horario…», «el choque dice con que turno se pisa»), `availability.test.ts` («reprogramar sin cambiar practica ni profesional no vuelve a advertir…»), E2E 07 («arrastrar un turno pide confirmación…»). |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-23 Reactivar un turno cancelado o ausente

| Campo | Detalle |
|---|---|
| Objetivo | Deshacer una cancelación o una ausencia. |
| Actor | `appointments:manage`. |
| Controles | Diálogo del turno › **Reactivar turno**; si aparecen advertencias, **Reactivar igual**. La agenda oculta cancelados y ausentes con el filtro por defecto «Sin cancelados ni ausentes». |
| Decisiones | Vuelve a pendiente; si el horario ya lo ocupa otro turno, 409 con el horario del choque. |
| Endpoint | `POST /api/appointments/{id}/reactivate`. |
| Código y pruebas | `reactivateAppointment`; `appointments.test.ts`, E2E 10. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-24 Cierre administrativo del turno atendido

| Campo | Detalle |
|---|---|
| Objetivo | Que ningún turno atendido quede sin cobrar ni sin explicación. |
| Actor | `services:write` (admin y recepción). |
| Entradas | Inicio › **Pendientes de facturar** («Turnos atendidos sin cerrar» › **Cerrar turno**; «Prácticas realizadas sin prestación» › **Registrar prestación**); diálogo de un turno atendido › «¿Cómo se cierra este turno?». |
| Decisiones | **Registrar prestación** (FLOW-31), **Sesión de tratamiento** («¿De qué tratamiento es esta sesión?»: el cobro va con el ítem del plan) o **Sin cargo** («Motivo»). |
| Endpoints | `POST /api/patients/{id}/services` con `appointmentId`, `POST /api/appointments/{id}/close`, `GET /api/billing/pending`. |
| Entidades | `PerformedService` o `Appointment.closureKind/closureReason/closureTreatmentItemId`; auditoría `APPOINTMENT_CLOSED` o `SERVICE_RECORDED`. |
| Errores | 409 `NOT_PENDING` si ya tiene prestación o cierre; 422 ítem de otro paciente. |
| Código y pruebas | `domain/status.ts` (`billingState`), `components/appointments/close-panel.tsx`, `components/billing/pending-billing.tsx`; `appointmentClosure.test.ts`, E2E 10. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |
