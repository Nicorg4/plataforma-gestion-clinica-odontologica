# Plan de datos de la demo

Conjunto mínimo y sintético para grabar la demo sin improvisar. Lo carga `npm run demo:minimal` (archivo `backend/prisma/demo/minimal.ts`) a través de la API, con las mismas validaciones que la interfaz. Todos los nombres, documentos y teléfonos son inventados; los documentos usan el rango 99.000.0xx, elegido solo para estas fixtures (sin garantía de que un número no exista fuera de la demo), y los correos usan `example.com`.

## Fechas

| Día | Definición | Uso |
|---|---|---|
| D | Día hábil (lunes a viernes) de la grabación, en `America/Argentina/Buenos_Aires`. Se pasa con `--day AAAA-MM-DD`. | Turnos de la historia principal (10:00 y 11:00). |
| D-2 | Dos días hábiles antes de D. | Consulta con cobertura ya cobrada (antecedente de la liquidación). |
| D-5 | Cinco días hábiles antes de D. | Consulta impaga (saldo pendiente) y comienzo de la vigencia del convenio. |
| D+1 | Día hábil siguiente a D. | Turnos para los recordatorios. |

Si se graba fuera del horario de los turnos (por ejemplo, a las 16:00), marcar «atendido» un turno de las 10:00 funciona igual; si se graba antes de las 10:00, la interfaz pide confirmar porque el turno todavía no empezó: es el comportamiento real y no hay que cambiar el reloj del sistema. Si el día de grabación cae fin de semana, cargar la demo con el viernes anterior o el lunes siguiente como D: el script rechaza sábados y domingos.

## Organización, sede y usuarios

| Alias | Nombre | Usuario | Rol | Sede | Clave | Origen |
|---|---|---|---|---|---|---|
| ORG | Consultorio Demo Sonrisas | — | — | — | — | Instalación inicial (prólogo) |
| SEDE | Sede Centro | — | — | — | — | Instalación inicial |
| ADMIN | Ana Torres | `admin.demo` | Administrador puro | todas | La elegida en la instalación | Instalación inicial |
| RECEP | Rosa Ramírez | `recepcion.demo` | Recepción | Sede Centro | Definitiva, generada por el script | Script |
| DRA | Dra. Laura Méndez (MP-1001, color verde azulado) | `dra.mendez` | Odontóloga | Sede Centro | Definitiva, generada | Script |
| DR | Dr. Pablo Ortiz (MP-1002, color violeta) | `dr.ortiz` | Odontólogo | Sede Centro | Definitiva, generada | Script |
| NUEVO | Nicolás Vera | `nuevo.demo` | Recepción | Sede Centro | **Temporal**: se cambia en el primer ingreso (bloque B) | Script |

El script imprime las claves una sola vez. Guardarlas fuera del repositorio y no mostrarlas en la grabación.

## Agenda

| Profesional | Días | Horario | Prácticas |
|---|---|---|---|
| DRA | Lunes a viernes | 09:00 a 18:00 | Todas |
| DR | Lunes a viernes | 09:00 a 13:00 | Todas |

## Prácticas (precios simples)

| Código | Práctica | Duración | Precio de catálogo |
|---|---|---|---|
| CON | Consulta | 30 min | 10.000 |
| LIM | Limpieza dental | 30 min | 20.000 |
| OBT | Obturación simple | 45 min | 30.000 |
| RXP | Radiografía periapical | 15 min | 12.000 |
| END | Endodoncia | 60 min | 60.000 |

## Cobertura

| Elemento | Valor |
|---|---|
| Módulo | Activado por el script |
| Cobertura | Obra Social Demo (obra social), plan «Plan 100» |
| Convenio | Vigente desde D-5. CON: cubre 7.000, coseguro 3.000. LIM: cubre 14.000, coseguro 6.000. END: cubre 50.000, coseguro 10.000, exige autorización. |
| Cotización del dólar | 1.000 pesos por dólar (cargada por el script) |

## Pacientes

| Alias | Nombre | Documento | Teléfono / WhatsApp | Cobertura | Antecedentes precargados | Estado esperado al empezar | Rol en la demo |
|---|---|---|---|---|---|---|---|
| P1 | Martina Quiroga | DNI 99000001 | 11 5555-0101 / sí | Particular | Ninguno | Turno D 10:00 con DRA (Consulta), pendiente. Cuenta en 0. | Protagonista: confirmación, clínica, plan, prestación, cobros, saldo a favor. |
| P2 | Julián Benítez | DNI 99000002 | 11 5555-0102 / sí | Particular | Turno D-5 atendido y consulta de 10.000 sin pagar. Mensaje del equipo: «Debe la consulta…». | Saldo a cobrar 10.000. | Deudor en reportes; cobro en dólares (bloque extendido). |
| P3 | Sofía Ledesma | DNI 99000003 | 11 5555-0103 / sí | Plan 100, afiliado DEMO-0003, desde D-5 | Turno D-2 atendido, consulta con cobertura (paga 3.000, cubre 7.000) y coseguro cobrado. | Turno D 11:00 con DRA (Limpieza). Saldo 0. | Prestación con cobertura y liquidación. |
| P4 | Tomás Aguirre | DNI 99000004 | 11 4000-0404 / **no** (fijo) | Particular | Ninguno | Turno D+1 09:30 con DR. | Recordatorio sin WhatsApp: «Llamar» y «Marcar avisado». |
| P5 | Valentina Sosa | DNI 99000005 | 11 5555-0105 / sí | Particular | Ninguno | Turno D+1 10:00 con DRA. | Recordatorio por WhatsApp; cancelación y reactivación. |

## Qué se precarga y qué se crea en cámara

| Se precarga (script) | Se crea en cámara |
|---|---|
| Usuarios, perfiles, horarios, prácticas, cobertura, convenio, cotización | Confirmación del turno de P1 |
| Pacientes P1 a P5 y la cobertura de P3 | Nota clínica, odontograma, archivo y plan de P1 |
| Turnos de D, D+1 y los atendidos de D-5 y D-2 | Prestaciones, cobros y uso de saldo a favor de P1 |
| Antecedentes de P2 (deuda) y P3 (consulta cubierta cobrada) | Prestación con cobertura de P3 y la liquidación |
| | Importación del CSV, recordatorios de D+1, reportes, backup y restauración |

Ninguna acción mostrada como nueva está precargada.

## Conciliación de la historia principal (P1, día D)

| Paso | Acción | Prestaciones vigentes | Pagado / imputado | Saldo a cobrar | Saldo a favor | Entrada nueva a caja |
|---|---|---|---|---|---|---|
| 0 | Estado inicial | 0 | 0 | 0 | 0 | 0 |
| 1 | Recepción registra la prestación del ítem «Obturación simple» pieza 16 (precio acordado = catálogo 30.000) | 30.000 | 0 | 30.000 | 0 | 0 |
| 2 | Pago 10.000 en efectivo | 30.000 | 10.000 | 20.000 | 0 | 10.000 |
| 3 | Pago 25.000 por transferencia | 30.000 | 30.000 | 0 | 5.000 | 25.000 |
| 4 | Prestación «Radiografía periapical» 12.000 cerrando el turno de D 10:00 | 42.000 | 30.000 | 12.000 | 5.000 | 0 |
| 5 | Cobro usando 5.000 de saldo a favor | 42.000 | 35.000 | 7.000 | 0 | 0 (no es dinero nuevo) |
| 6 | Pago 7.000 con tarjeta | 42.000 | 42.000 | 0 | 0 | 7.000 |
| Total P1 | | | | **0** | **0** | **42.000** |

La realización clínica del ítem (paso previo al 1, hecho por DRA) no cambia ningún importe.

## Conciliación de cobertura y liquidación (P3)

| Paso | Acción | Paciente paga | A cargo de la cobertura | Caja del día D |
|---|---|---|---|---|
| A | Antecedente D-2: consulta con cobertura, coseguro cobrado ese día | 3.000 (en D-2) | 7.000 | 0 |
| B | D: Limpieza con cobertura | 6.000 | 14.000 | — |
| C | D: cobro del coseguro en efectivo | — | — | 6.000 |
| D | Liquidación Obra Social Demo, período D-5 a D | — | Reclamado 21.000 (7.000 + 14.000) | — |
| E | Resultado: consulta aprobada; limpieza con débito, aprobado 12.000 («Falta firma del afiliado») | — | Aprobado 19.000, debitado 2.000 | — |
| F | Pago de la cobertura 19.000 | — | Liquidación pagada | 0 (no entra en la caja) |

## Caso en dólares (P2, bloque extendido)

| Paso | Acción | Saldo de P2 | Caja de D |
|---|---|---|---|
| Inicial | Deuda de D-5 | 10.000 | — |
| 1 | Pago de US$ 10 en efectivo a 1.000 | 0 | +10.000 en pesos equivalentes y US$ 10 en «En dólares» |

## Caja esperada del día D

| Concepto | Importe |
|---|---|
| P1: 10.000 + 25.000 + 7.000 | 42.000 |
| P3: coseguro | 6.000 |
| P2: US$ 10 a 1.000 (si se graba el bloque extendido) | 10.000 |
| **Total cobrado en pesos** | **48.000** sin el bloque en dólares, **58.000** con él |
| En dólares | US$ 0 o US$ 10 |
| Saldo a favor aplicado | 5.000 (no suma en el total) |

## Reportes del período D-5 a D (después de la historia y el bloque extendido)

| Reporte | Valor esperado |
|---|---|
| Cobranzas: total | 3.000 (D-2) + 58.000 (D) = 61.000 |
| Prestaciones: a cargo de pacientes | P2 10.000 + P3 3.000 + P3 6.000 + P1 30.000 + P1 12.000 = 61.000 |
| Prestaciones: a cargo de coberturas | 7.000 + 14.000 = 21.000 |
| Saldos | Sin deudores si se cobró todo; con P2 en 10.000 si no se grabó el bloque en dólares |

## Archivos de ejemplo

En [fixtures/](fixtures/):

| Archivo | Uso | Resultado esperado |
|---|---|---|
| `radiografia-demo.png` | Archivo clínico válido (PNG 320 × 200, patrón gris) | Se sube como «Radiografía» |
| `consentimiento-demo.pdf` | Archivo clínico válido (PDF de una página con la leyenda «documento de demostración») | Se sube como «Consentimiento» |
| `archivo-invalido.txt` | Texto plano | Rechazado: «Solo se aceptan archivos PDF, JPG o PNG» |
| `pacientes-demo.csv` | Importación con 4 filas | 2 importadas, 2 con error |

### Filas de `pacientes-demo.csv`

| Fila | Paciente | Documento | Resultado | Motivo |
|---|---|---|---|---|
| 2 | Lucas Herrera | 99000011 | Se importa | — |
| 3 | Camila Ríos | 99000012 | Se importa | — |
| 4 | Martina Quiroga | 99000001 | Se omite | Ya existe (P1) |
| 5 | Sin apellido | 99000013 | Se omite | Falta el apellido |

Los teléfonos son valores sintéticos de ensayo y no son destinos autorizados. No abrir ni enviar mensajes o llamadas a estos números; para probar comunicaciones usar un número propio autorizado.
