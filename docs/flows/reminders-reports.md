# Recordatorios y reportes

Flujos FLOW-38 y FLOW-39. Índice general en [README.md](README.md).

## Estados del recordatorio

El estado mostrado se calcula al leer: mientras el aviso no se envió, usa el teléfono y la marca de WhatsApp actuales del paciente; si el turno se canceló o se movió de día, se muestra como cancelado.

```mermaid
stateDiagram-v2
  direction LR
  [*] --> PENDING: Generar (paciente con — celular válido)
  [*] --> FAILED: Generar (sin celular válido)
  FAILED --> PENDING: Se corrige el teléfono — antes de enviar
  PENDING --> SENT: WhatsApp abierto — o «Marcar avisado»
  SENT --> CONFIRMED: «Confirmó» — (confirma el turno)
  PENDING --> CONFIRMED: «Confirmó»
  PENDING --> CANCELLED: Descartar, turno cancelado — o reprogramado a otro día
  SENT --> CANCELLED: Descartar, turno cancelado — o reprogramado
  FAILED --> CANCELLED: Descartar
```

```mermaid
flowchart TB
  A([Recordatorios]) --> B[Día por defecto: hoy + — anticipación configurada]
  B --> C[Generar los que faltan]
  C --> D{Por turno pendiente — o confirmado del día}
  D --> E{¿Celular válido?}
  E -- No --> F[Aviso fallido: — «no tiene un celular válido»]
  E -- Sí --> G{¿Usa WhatsApp?}
  G -- Sí --> H[«Enviar por WhatsApp» abre wa.me — con el mensaje escrito]
  G -- No --> I[«Llamar» + «Marcar avisado»]
  H --> J[Queda enviado]
  I --> J
  J --> K{¿El paciente respondió?}
  K -- Confirmó --> L[Turno confirmado]
  K -- No viene --> M[Descartar y cancelar — el turno desde la agenda]
```

## FLOW-38 Recordatorios por WhatsApp o llamada

| Campo | Detalle |
|---|---|
| Objetivo | Avisar a los pacientes de sus turnos y registrar la confirmación. |
| Actor | `appointments:manage` (admin y recepción). |
| Controles | `/reminders`: «Día anterior», «Día siguiente», «Turnos del …», **Generar los que faltan**; por aviso: **Enviar por WhatsApp** (o **Reenviar**), **Llamar** y **Marcar avisado** si el paciente no usa WhatsApp, **Confirmó**, **Descartar**. |
| Decisiones | Cada usuario genera, ve y marca solo los avisos de los turnos de sus sedes (la misma regla que la agenda; el admin ve todas). Un aviso por turno y día (único por turno y fecha). El mensaje se arma con la plantilla de Configuración (FLOW-12). Mientras no se envió, el aviso usa el teléfono vigente del paciente. «Enviar por WhatsApp» solo abre WhatsApp: el sistema no sabe si el mensaje llegó; el envío y la confirmación se registran a mano. |
| Endpoints | `GET /api/reminders?date=`, `POST /api/reminders/generate`, `POST /api/reminders/{id}/sent`, `/confirm`, `/cancel`. Confirmar usa la misma transición de estado que la agenda. |
| Entidades | `Reminder` (teléfono y mensaje al enviarse), `Appointment.status = CONFIRMED`; auditoría `REMINDERS_GENERATED` y `APPOINTMENT_STATUS_CHANGED` con `porRecordatorio`. |
| Errores | 409 `INVALID_REMINDER_STATUS` (por ejemplo, descartar un aviso ya confirmado). |
| Código y pruebas | `backend/src/modules/reminders/*` (`domain/message.ts` para el número de WhatsApp), `organizations/domain/settings.ts` (plantilla), `app/(app)/reminders/page.tsx`; `unit/reminderMessage.test.ts`, `reminders.test.ts`, `organizationSettings.test.ts`, E2E 12. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-39 Reportes y exportación CSV

| Campo | Detalle |
|---|---|
| Objetivo | Resumir la operación de un período. |
| Actor | `reports:read` (admin y recepción). |
| Controles | `/reports`: «Desde», «Hasta», «Sede», «Profesional», **Ver**; pestañas **Turnos** (por profesional: turnos, atendidos, ausentes, cancelados, ausentismo), **Cobranzas** (por medio y moneda con equivalente en pesos, y por día), **Prestaciones** (por profesional y por práctica, separando lo que paga el paciente y lo que paga la cobertura), **Saldos** (deudores; el nombre lleva a la cuenta del paciente); **Exportar CSV** en cada tabla. |
| Reglas | Las cobranzas cuentan cobros vigentes a pacientes en ARS equivalentes; no incluyen el uso de saldo a favor ni los pagos de liquidaciones. El corte por día usa la zona horaria del consultorio. El CSV usa `;`, BOM para Excel, coma decimal y neutraliza fórmulas (`=`, `+`, `-`, `@`). |
| Endpoints | `GET /api/reports/appointments`, `/collections`, `/services`, `/debtors`. |
| Entidades | Solo lectura: `Appointment`, `Payment`, `PerformedService`. |
| Código y pruebas | `backend/src/modules/reports/*`, `backend/src/shared/csv.ts`, `frontend/src/lib/csv.ts`; `reports.test.ts`, `frontend/test/csv.test.ts y frontend/test/guided-tour.test.tsx`, E2E 12. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |
