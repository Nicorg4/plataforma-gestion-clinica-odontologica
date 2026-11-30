# Tratamiento, prestaciones y cobros

Flujos FLOW-29 a FLOW-33. Índice general en [README.md](README.md).

Conceptos que el sistema mantiene separados:

| Concepto | Qué es | Quién lo registra |
|---|---|---|
| Ítem realizado (`TreatmentItem.status = COMPLETED`) | Hecho clínico: el odontólogo terminó esa práctica del plan. | Odontólogo |
| Prestación (`PerformedService`) | Hecho financiero: lo que se le cobra al paciente (y, con cobertura, lo que se liquida). | Recepción o admin |
| Turno atendido | El paciente vino. No implica prestación (FLOW-24). | Odontólogo o recepción |
| Pago (`Payment`) | Dinero que entra, en ARS o USD; se imputa a prestaciones. | Recepción o admin |
| Uso de saldo a favor (`CreditApplication`) | Aplicar un excedente anterior a una deuda nueva. No es dinero nuevo. | Recepción o admin |
| Saldo a cobrar | Siempre derivado: prestaciones vigentes − pagos y créditos imputados. No se guarda. | Calculado |

## Estados del plan y de los ítems

```mermaid
stateDiagram-v2
  direction LR
  [*] --> DRAFT: Crear plan
  DRAFT --> ACCEPTED: Registrar aceptación — (todos los ítems cotizados)
  ACCEPTED --> DRAFT: Cambiar el precio — de un ítem
  DRAFT --> COMPLETED: Todos los ítems — realizados o cancelados
  ACCEPTED --> COMPLETED: Todos los ítems — realizados o cancelados
  DRAFT --> CANCELLED: Todos los ítems — cancelados
  ACCEPTED --> CANCELLED: Todos los ítems — cancelados
```

```mermaid
stateDiagram-v2
  direction LR
  [*] --> PLANNED: Agregar práctica
  PLANNED --> IN_PROGRESS: Iniciar
  PLANNED --> COMPLETED: Marcar realizado — o registrar su prestación
  IN_PROGRESS --> COMPLETED: Marcar realizado — o registrar su prestación
  PLANNED --> CANCELLED: Cancelar con motivo
  IN_PROGRESS --> CANCELLED: Cancelar con motivo
  COMPLETED --> PLANNED: Anular la prestación — (si el odontólogo no lo marcó)
```

## Secuencia: atención y cobro

```mermaid
sequenceDiagram
  autonumber
  actor R as Recepción
  actor O as Odontólogo
  participant W as Interfaz web (navegador)
  participant A as API (Express)
  participant D as PostgreSQL
  R->>W: Agenda › turno › Confirmar
  W->>A: POST /api/appointments/{id}/status CONFIRMED
  A->>D: UPDATE Appointment + AuditLog
  O->>W: Ficha › Historia › nueva nota (turno del día)
  W->>A: POST /api/patients/{id}/clinical
  A->>D: INSERT ClinicalEntry (solo agregado) + AuditLog
  O->>W: Tratamiento › Marcar realizado
  W->>A: POST …/treatment-plans/{plan}/items/{item}/complete
  A->>D: UPDATE TreatmentItem COMPLETED
  O->>W: Diálogo del turno › Marcar atendido
  W->>A: POST /api/appointments/{id}/status ATTENDED
  A->>D: UPDATE Appointment (queda pendiente de cerrar)
  R->>W: Inicio › Prácticas realizadas sin prestación › Registrar prestación
  W->>A: POST /api/patients/{id}/services (ítem del plan, turno)
  A->>D: INSERT PerformedService con precio acordado (y cobertura si aplica)
  R->>W: Cuenta › Registrar pago
  W->>A: POST /api/patients/{id}/payments
  A->>D: SELECT … FOR UPDATE del paciente, INSERT Payment y PaymentAllocation
  A-->>W: Cuenta con saldo derivado
```

## FLOW-29 Plan de tratamiento y presupuesto

| Campo | Detalle |
|---|---|
| Objetivo | Planificar prácticas por pieza y acordar el precio con el paciente. |
| Actores | Armar: `treatment:write` (odontólogo, sin ver importes). Cotizar y aceptar: `treatment:price` (admin y recepción, sin ver piezas ni notas). |
| Controles | Ficha › **Tratamiento**: «Nuevo plan de tratamiento» › **Crear plan**; **Agregar práctica** («Práctica», «Pieza (opcional)», «Superficies (opcional)», «Notas clínicas (opcional)»); recepción: «Precio acordado» (con atajos ±10 % y ±25 % sobre el catálogo) › **Guardar precio**; registrar la aceptación. |
| Decisiones | No se acepta si falta cotizar algún ítem (422 `UNPRICED_ITEMS`). Cambiar efectivamente un precio acordado de un plan aceptado lo vuelve a `DRAFT` (un importe normalizado equivalente conserva la aceptación) y exige una nueva aceptación. |
| Endpoints | `GET/POST /api/patients/{id}/treatment-plans`, `POST …/{plan}/items`, `PUT …/items/{item}/price`, `POST …/{plan}/accept`. |
| Entidades | `TreatmentPlan`, `TreatmentItem`; auditoría `TREATMENT_PLAN_CREATED`, `TREATMENT_ITEM_ADDED`, `TREATMENT_ITEM_PRICED` (con `reabreAceptacion`), `TREATMENT_PLAN_ACCEPTED`. |
| Código y pruebas | `backend/src/modules/treatment/*`, `components/clinical/treatment-tab.tsx`; `treatment.test.ts`, E2E 09. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-30 Ejecución clínica de los ítems

| Campo | Detalle |
|---|---|
| Objetivo | Registrar el avance clínico del plan. |
| Actores | `treatment:write` para **Iniciar** y **Marcar realizado**; `treatment:cancel` (todos) para **Cancelar** con motivo. |
| Reglas | Un ítem cancelado o ya realizado no se marca realizado. «Marcar realizado» no cobra nada: deja el ítem en «Prácticas realizadas sin prestación» del inicio de recepción. Las sesiones intermedias de un tratamiento largo se cierran como «Sesión de tratamiento» (FLOW-24) y se cobra una sola vez, con la prestación del ítem. |
| Endpoints | `POST …/items/{item}/start`, `…/complete`, `…/cancel`. |
| Entidades | `TreatmentItem`; auditoría `TREATMENT_ITEM_STARTED`, `TREATMENT_ITEM_COMPLETED`, `TREATMENT_ITEM_CANCELLED`. En la pantalla de Auditoría figuran como «Plan de tratamiento de …», sin la práctica ni la pieza. |
| Código y pruebas | `treatment.test.ts` («el odontologo marca realizado y recepcion registra…», «el odontologo no marca realizado un item cancelado…»), E2E 09. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-31 Registrar, ajustar y anular prestaciones

| Campo | Detalle |
|---|---|
| Objetivo | Generar el cargo al paciente. |
| Actores | Registrar: `services:write`. Ajustar precio: `services:price`. Anular: `services:void` (recepción solo el mismo día; admin siempre). El odontólogo ve el historial sin importes. |
| Entradas | Ficha › **Prestaciones** › **Registrar prestación** («Práctica realizada», «Profesional que la realizó»); diálogo del turno atendido › **Registrar prestación** («Qué se realizó»: práctica del catálogo o ítem del plan); Tratamiento › **Registrar prestación** del ítem; Inicio › Pendientes de facturar. |
| Precio | Ítem del plan: precio acordado. Con cobertura y convenio: coseguro (FLOW-36). Si no: precio del catálogo, congelado. **Ajustar precio** permite ±10 % o ±25 %, nunca por debajo de lo ya pagado. |
| Reglas | Fecha no futura (tolerancia de 5 minutos). No a pacientes archivados. Una prestación liquidada no se anula. Anular la prestación de un ítem lo devuelve a pendiente salvo que el odontólogo lo haya marcado realizado. |
| Endpoints | `GET/POST /api/patients/{id}/services`, `POST …/services/{sid}/price`, `POST …/services/{sid}/void`. |
| Entidades | `PerformedService` (precio, monto de cobertura, autorización, anulación con motivo), auditoría `SERVICE_RECORDED`, `SERVICE_PRICE_CHANGED`, `SERVICE_VOIDED`. Un trigger impide borrar prestaciones. |
| Código y pruebas | `backend/src/modules/billing/*`, `components/billing/services-tab.tsx`; `billing.test.ts`, `treatment.test.ts`, E2E 06 y 09. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-32 Cobros, saldo a favor y anulaciones

| Campo | Detalle |
|---|---|
| Objetivo | Registrar el dinero que entra y aplicarlo a la deuda. |
| Actores | `payments:create`; anular: `payments:void` (recepción el mismo día, admin siempre). |
| Controles | Ficha › **Cuenta** (Prestaciones, Pagos, Saldo a cobrar, Saldo a favor) › **Registrar pago**: muestra los mensajes del equipo; «Medios de pago» con una o más líneas («Importe», «Moneda», «Medio de pago», «Referencia (opcional)»); saldo a favor como medio si hay; con USD, la cotización vigente y el equivalente en pesos. En cada pago: **Anular** con motivo. |
| Decisiones | El pago se imputa a las prestaciones pendientes más antiguas (o a las elegidas); lo que excede queda como saldo a favor. Usar saldo a favor no es dinero nuevo: no suma en la caja. Si la cotización cambió mientras se cobraba, el backend rechaza el pago para que se revise. Un pago en USD guarda monto original, cotización y equivalente en pesos (una restricción verifica que cierren); en la cuenta y la caja se ve «US$ X · medio» con la conversión desplegable. Mercado Pago es un medio más con referencia opcional: no hay integración. Un pago cuyo saldo a favor ya se usó en otro cobro no se anula hasta anular ese uso de saldo a favor; si no, la cuenta mostraría un uso de saldo que ya no cubre nada. |
| Endpoints | `GET /api/patients/{id}/account`, `POST /api/patients/{id}/payments`, `POST …/payments/{pid}/void`, `POST …/credits/{cid}/void`. |
| Entidades | `Payment`, `PaymentAllocation`, `CreditApplication`; auditoría `PAYMENT_RECORDED`, `PAYMENT_VOIDED`, `CREDIT_APPLIED`, `CREDIT_VOIDED`. Las operaciones sobre la cuenta bloquean la fila del paciente. |
| Errores | 422 sin medios de pago, 422 falta la cotización, 409 `EXCHANGE_RATE_CHANGED`, 403 `VOID_WINDOW_CLOSED` (recepción anulando algo de otro día), 409 `CREDIT_IN_USE`. |
| Código y pruebas | `billing.service.ts`, `domain/balance.ts`, `components/billing/account-tab.tsx`, `charge-form.tsx`, `payment-amount.tsx`; `unit/balance.test.ts`, `billing.test.ts` (incluye pagos simultáneos), E2E 06 y 10. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-33 Caja del día y cotización del dólar

| Campo | Detalle |
|---|---|
| Objetivo | Ver lo cobrado en el día y mantener la cotización. |
| Actores | Caja: `account:read` (admin y recepción). Cotización: `exchange-rate:manage` (admin y recepción). |
| Controles | `/cash`: «Día anterior», «Día siguiente», fecha con calendario, **Ver**, **Volver a hoy**; totales («Total cobrado en pesos», «En dólares», «Saldo a favor aplicado», «Anulados»), «Por medio de pago» y «Movimientos» (anulados tachados, uso de saldo marcado «No suma»). `/settings` › **Consultorio: cotización del dólar**: «Nueva cotización (pesos por dólar)», **Guardar cotización**, «Historial de cambios» paginado de a 10. |
| Reglas | La caja solo incluye cobros a pacientes; el pago de una liquidación (FLOW-37) no entra en la caja. |
| Endpoints | `GET /api/cash?date=`, `GET/POST /api/exchange-rates`. |
| Entidades | `Payment`, `CreditApplication`, `ExchangeRate` (solo agregado); auditoría `EXCHANGE_RATE_SET`. |
| Código y pruebas | `backend/src/modules/cash/*`; `cash.test.ts`, E2E 10. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |
