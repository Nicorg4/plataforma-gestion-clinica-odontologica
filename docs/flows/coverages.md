# Coberturas y liquidaciones

Flujos FLOW-34 a FLOW-37. Índice general en [README.md](README.md).

Todo este capítulo depende del módulo de coberturas (FLOW-13). Apagado, los menús desaparecen, la API responde 403 `MODULE_DISABLED` y las prestaciones nuevas no aplican cobertura.

```mermaid
flowchart TB
  M{Módulo activo?} -- No --> X[Prestaciones particulares — sin cobertura]
  M -- Sí --> C[Cobertura → planes → convenio — con vigencia · FLOW-34]
  C --> A[Afiliación del paciente — con número y vigencia · FLOW-35]
  A --> P[Registrar prestación · FLOW-36]
  P --> Q{¿Cobertura vigente — y convenio para — la práctica?}
  Q -- No --> P1[Precio de catálogo — al paciente]
  Q -- Sí --> Q2{¿Exige autorización?}
  Q2 -- Sí, sin número --> Q3[Rechazada: — falta autorización]
  Q2 -- No o con número --> P2[Paciente paga el coseguro; — el resto queda a liquidar]
  P2 --> L[Liquidación del período · FLOW-37]
```

## Estados de la liquidación

```mermaid
stateDiagram-v2
  direction LR
  [*] --> DRAFT: Armar liquidación — (prestaciones del período)
  DRAFT --> SUBMITTED: Marcar como presentada
  DRAFT --> CANCELLED: Anular con motivo
  SUBMITTED --> CANCELLED: Anular — (sin resultados cargados)
  SUBMITTED --> PAID: Registrar pago — (todas resueltas)
```

```mermaid
stateDiagram-v2
  direction LR
  [*] --> PENDING
  PENDING --> APPROVED: Aprobar
  PENDING --> DEBITED: Débito con importe — menor y motivo
  PENDING --> REJECTED: Rechazar con motivo
  REJECTED --> [*]: la prestación queda libre — para otra liquidación
```

## FLOW-34 Coberturas, planes y convenios

| Campo | Detalle |
|---|---|
| Objetivo | Cargar obras sociales y prepagas con lo que pagan por práctica. |
| Actor | `coverages:manage` (admin y recepción, con el módulo activo). |
| Controles | `/coverages`: **Nueva cobertura** («Nombre», «Tipo»: obra social, prepaga u otra); en cada cobertura, nuevo plan y **Agregar plan**; elegido un plan, **Nuevo convenio** o **Editar** («Vigente desde», «Hasta (opcional)», por práctica «Cubre», «Coseguro», «Autorización») › **Guardar convenio**. Activar o desactivar coberturas y planes. |
| Reglas | Las vigencias de convenios de un mismo plan no se superponen (restricción `EXCLUDE`). Nombres únicos. Editar un convenio cierra su vigencia o reemplaza los importes; las prestaciones ya registradas conservan los importes congelados. |
| Endpoints | `GET /api/coverages`, `POST /api/coverages/providers`, `PATCH …/providers/{id}`, `POST …/providers/{id}/plans`, `PATCH …/plans/{id}`, `GET/POST …/plans/{id}/agreements`, `PUT …/agreements/{id}`. |
| Entidades | `CoverageProvider`, `CoveragePlan`, `Agreement`, `AgreementItem`; auditoría `COVERAGE_SAVED`, `AGREEMENT_SAVED`. |
| Errores | 409 `AGREEMENT_OVERLAP`, 409 `DUPLICATE_NAME`, 422 `INVALID_PRACTICE`. |
| Código y pruebas | `backend/src/modules/coverages/*`, `app/(app)/coverages/page.tsx`; `coverages.test.ts`, E2E 11. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-35 Cobertura del paciente

| Campo | Detalle |
|---|---|
| Objetivo | Indicar a qué plan está afiliado el paciente. |
| Actor | `patients:write` (con el módulo activo). |
| Controles | Ficha › Resumen › tarjeta **Cobertura**: «Obra social o prepaga», «Plan», «Número de afiliado», «Desde», «Hasta (opcional)» › **Guardar cobertura**; **Quitar**. Sin cobertura: «Particular: no tiene cobertura asignada.» |
| Reglas | Una nueva cobertura principal archiva la anterior (historial, sin borrar). No se asigna a un paciente archivado. |
| Endpoints | `GET/POST /api/patients/{id}/coverages`, `POST …/coverages/{coverageId}/archive`. |
| Entidades | `PatientCoverage`; auditoría `PATIENT_COVERAGE_SAVED`, `PATIENT_COVERAGE_ARCHIVED`. |
| Código y pruebas | `components/patients/patient-coverage-card.tsx`; `coverages.test.ts`, E2E 11. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-36 Prestación con cobertura, coseguro y autorización

| Campo | Detalle |
|---|---|
| Objetivo | Repartir el importe entre paciente y cobertura. |
| Actor | `services:write`. |
| Controles | Al elegir la práctica en **Registrar prestación**, se muestra qué cubre la cobertura vigente, el coseguro y, si corresponde, el campo de autorización; opción para cobrarla como particular. |
| Reglas | Con cobertura vigente a la fecha de la prestación y convenio para la práctica: precio al paciente = coseguro; `coverageAmount` = lo que cubre. Sin convenio: catálogo completo. Autorización obligatoria si el convenio la exige. El odontólogo no ve importes en la cotización. |
| Endpoints | `GET /api/patients/{id}/coverage-quote?practiceId=`, `POST /api/patients/{id}/services` (`applyCoverage`, `authorizationCode`). |
| Entidades | `PerformedService` con `price`, `coverageAmount`, `patientCoverageId`, `authorizationCode`. |
| Errores | 422 `AUTHORIZATION_REQUIRED`. |
| Código y pruebas | `billing.service.ts` (`resolveCoverage`), `components/billing/coverage-notice.tsx`; `coverages.test.ts`, `frontend/test/coverage-audit.test.ts`, E2E 11. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-37 Liquidación a la cobertura

| Campo | Detalle |
|---|---|
| Objetivo | Presentar a la cobertura lo que le corresponde pagar y registrar su respuesta. |
| Actor | `liquidations:manage` (admin y recepción, con el módulo activo). |
| Controles | `/liquidations` › **Nueva liquidación** («Cobertura», «Desde», «Hasta») › **Armar liquidación**. Detalle `/liquidations/[id]`: totales (Reclamado, Aprobado, Debitado, Rechazado), tabla (Fecha, Paciente, Práctica, Reclamado, Resultado), **Marcar como presentada**, por prestación **Aprobar**, **Débito** («Lo que aprobó la cobertura», «Motivo del débito»), **Rechazar**; **Registrar pago** («Importe recibido», «Referencia (opcional)»); **Exportar CSV**; **Anular liquidación**. |
| Reglas | Entran las prestaciones no anuladas, con monto de cobertura, de esa cobertura y en el período, que no estén en otra liquidación activa (índice único parcial). Se paga solo con todas las prestaciones resueltas. Una prestación rechazada queda libre para otra liquidación. No se anula una liquidación con resultados cargados. Una prestación liquidada no se puede anular. El pago de la liquidación no entra en la caja del día. |
| Endpoints | `GET/POST /api/liquidations`, `GET /api/liquidations/{id}`, `GET …/{id}/export`, `POST …/{id}/submit`, `POST …/{id}/items/{itemId}/result`, `POST …/{id}/payment`, `POST …/{id}/cancel`. |
| Entidades | `Liquidation`, `LiquidationItem`; auditoría `LIQUIDATION_*`. |
| Errores | 422 `EMPTY_LIQUIDATION`, 422 `INVALID_DEBIT`, 422 `ITEMS_PENDING`, 422 `ITEMS_RESOLVED`, 409 `INVALID_LIQUIDATION_STATUS`, 409 `ALREADY_IN_LIQUIDATION`. |
| Código y pruebas | `backend/src/modules/liquidations/*`, `app/(app)/liquidations/*`; `liquidations.test.ts`, E2E 11. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |
