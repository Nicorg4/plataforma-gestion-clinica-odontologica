# Guion de grabación

Preparación previa: [README.md](README.md) (stack aislado y escenario cargado). Datos y conciliación: [data-plan.md](data-plan.md). Contrastar los rótulos con la interfaz del destino al ensayar; este guion no acredita una grabación realizada.

Convenciones:

- **Cuentas:** ADMIN `admin.demo`, RECEP `recepcion.demo`, DRA `dra.mendez`, DR `dr.ortiz`, NUEVO `nuevo.demo`. Cada una en su perfil de navegador.
- **D** es el día cargado con `--day`. «Inicio» es la pantalla de inicio de cada usuario.
- Duración estimada por paso a velocidad de demo con narración. El total incluye cambios de ventana.

## Bloque A. Prólogo: instalación (opcional, ≈ 3 min)

| ID | Rol / cuenta | Precondición | Ruta y acción | Valores | Resultado visual y persistido | Importes antes → después | Narración | Captura | Duración | Siguiente |
|---|---|---|---|---|---|---|---|---|---|---|
| A-01 | Quien instala, sin sesión | Stack recién levantado, sin instalación | Abrir `https://localhost:9443` | — | Redirige a «Configuración inicial» | — | «La primera vez, el sistema pide configurarse.» | A-01 asistente paso 1 | 0:20 | A-02 |
| A-02 | Igual | Código leído del log | Paso Organización: «Código de instalación», «Nombre de la organización» › **Siguiente** | Código; «Consultorio Demo Sonrisas» | Paso 2 | — | «El código sale del log del servidor y sirve una sola vez.» | — | 0:40 | A-03 |
| A-03 | Igual | — | Paso Primera sede › **Siguiente**; paso Administrador › **Finalizar** | «Sede Centro», «Av. Demo 123»; «Ana Torres», `admin.demo`, clave | Entra como admin; empieza el recorrido de bienvenida | — | «Se crean organización, sede y administrador en una sola operación.» | A-03 recorrido «Bienvenido/a» | 1:00 | A-04 |
| A-04 | ADMIN | Recorrido abierto | Recorrer con **Siguiente** hasta **Listo** | — | El recorrido no vuelve a aparecer | — | «Cada pantalla tiene su propio recorrido.» | — | 1:00 | Cargar el escenario fuera de cámara (README, paso 3) |

## Bloque B. Primer ingreso

Duración ≈ 3 min. NUEVO tiene clave temporal.

| ID | Rol / cuenta | Precondición | Ruta y acción | Valores | Resultado visual y persistido | Importes | Narración | Captura | Duración | Siguiente |
|---|---|---|---|---|---|---|---|---|---|---|
| B-01 | NUEVO | Perfil «Nuevo» sin sesión | `/login`: «Usuario», «Contraseña» › **Ingresar** | `nuevo.demo`, clave temporal | Lleva a «Cambiar contraseña» | — | «El administrador le dio una clave temporal.» | B-01 | 0:30 | B-02 |
| B-02 | NUEVO | — | «Contraseña actual», «Nueva contraseña», «Repetir nueva contraseña» › **Guardar contraseña** | Temporal; una nueva de 10+ caracteres | Inicio de recepción; arranca «Bienvenido/a» | — | «Hasta cambiarla no puede hacer nada más, ni por la API.» | — | 0:40 | B-03 |
| B-03 | NUEVO | Recorrido abierto | **Siguiente** por Menú, Búsqueda, Accesos rápidos, Tu usuario, Conexión, Ayuda › **Listo**; luego el recorrido de Inicio | — | `onboardingCompleted` y `toursSeen` guardados | — | «El recorrido se adapta al rol: recepción no ve nada clínico.» | B-03 paso «Accesos rápidos» | 1:20 | B-04 |
| B-04 | NUEVO | — | Mostrar el menú: no aparece Usuarios, Auditoría ni Backups; sí Agenda, Pacientes, Caja, Recordatorios, Reportes, Coberturas, Liquidaciones | — | — | — | «El menú sale de los permisos; el servidor los vuelve a revisar.» | B-04 menú de recepción | 0:30 | Cerrar la ventana NUEVO |

## Bloque C. Historia principal

Duración estimada: 18 min. Protagonista P1 Martina Quiroga; segunda paciente P3 Sofía Ledesma (cobertura).

| ID | Rol / cuenta | Precondición y estado | Ruta y acción | Valores | Resultado visual y persistido | Importes antes → después (P1 salvo indicación) | Narración | Captura | Duración | Siguiente |
|---|---|---|---|---|---|---|---|---|---|---|
| C-01 | RECEP | Turno de P1 D 10:00 pendiente | Inicio › mostrar «Turnos de hoy»; **Ver agenda**; clic en el turno de Martina › **Confirmar** | — | Turno confirmado (relleno) | Saldo 0 → 0 | «Recepción arranca el día confirmando los turnos.» | C-01 agenda con referencias | 1:00 | C-02 |
| C-02 | RECEP | — | Mostrar la leyenda de estados debajo de la grilla y la columna de la Dra. Méndez | — | — | — | «Cada turno muestra paciente y práctica; el color es del profesional.» | — | 0:30 | C-03 |
| C-03 | DRA | Perfil «Odontóloga» | Ingresar; Inicio muestra «Próximo paciente»; accesos rápidos › **Próximo paciente propio (si aún no terminó su turno)** | — | Ficha de P1 | — | «La odontóloga ve su próximo paciente y entra directo.» | C-03 inicio del odontólogo | 0:40 | C-04 |
| C-04 | DRA | Ficha de P1 | Pestaña **Historia clínica**: «Nueva nota de evolución», «Turno» = el de hoy › **Guardar nota** | «Consulta por sensibilidad en el sector superior derecho. Caries oclusal en 16.» | Nota con fecha y autor; queda vinculada al turno | — | «La historia es de solo agregado.» | C-04 historia | 1:00 | C-05 |
| C-05 | DRA | Nota creada | En la nota › **Agregar corrección** › **Guardar corrección** | «Corrijo: la caries es oclusal y distal en 16.» | La nota original queda intacta con la corrección debajo | — | «No se edita: se corrige, y queda la traza.» | C-05 corrección | 0:45 | C-06 |
| C-06 | DRA | — | Pestaña **Odontograma**: pieza 16, superficies O y D, condición Caries › **Registrar** | — | Estado actual con 16 O-D caries; entrada en Historial | — | «Numeración FDI; el estado se deriva del historial.» | C-06 odontograma | 1:00 | C-07 |
| C-07 | DRA | — | Pestaña **Archivos** › **Subir archivo**: «Archivo», «Categoría» › **Subir** | `radiografia-demo.png`, Radiografía | Archivo listado; descarga solo por el backend | — | «Solo PDF, JPG o PNG verificados por contenido.» | C-07 archivos | 0:45 | C-08 |
| C-08 | DRA | — | Pestaña **Tratamiento**: «Nuevo plan de tratamiento» › **Crear plan**; **Agregar práctica**: Obturación simple, pieza 16, superficies O y D › **Agregar** | Título «Restauración 16» | Plan en borrador; la odontóloga no ve importes | — | «Ella arma el plan; los precios los maneja recepción.» | C-08 plan del odontólogo | 1:00 | C-09 |
| C-09 | RECEP | Plan en borrador | Ficha de P1 › **Tratamiento**: precio acordado del ítem (botón **Catálogo**) › **Guardar precio**; **Registrar aceptación del presupuesto** | 30.000 | Plan aceptado; recepción no ve piezas | Saldo 0 → 0 | «La misma información, vista distinta según el rol.» | C-09 plan de recepción | 1:00 | C-10 |
| C-10 | DRA | Plan aceptado | **Tratamiento** › **Marcar realizado**; luego Agenda o ficha › turno de hoy › **Marcar atendido** | — | Ítem realizado; turno atendido pendiente de cerrar | Saldo 0 → 0 (realizar no factura) | «Hecho clínico, todavía sin cobro.» | — | 0:45 | C-11 |
| C-11 | RECEP | — | Inicio › **Pendientes de facturar**: «Prácticas realizadas sin prestación» › **Registrar prestación** | Ítem Obturación 16 | Prestación de 30.000 con el precio acordado | 0 → **30.000** | «Recepción convierte el hecho clínico en cargo.» | C-11 pendientes | 1:00 | C-12 |
| C-12 | RECEP | — | Ficha › **Cuenta** › **Registrar pago**: Importe, Moneda pesos, Medio Efectivo › **Registrar pago** | 10.000 | Pago listado | 30.000 → **20.000** | «Pagos parciales: el saldo se calcula, no se guarda.» | — | 0:45 | C-13 |
| C-13 | RECEP | — | **Registrar pago**: Transferencia, «Referencia (opcional)» | 25.000; «TRF-DEMO-1» | «5.000 quedan como saldo a favor» | 20.000 → **0**; a favor 0 → **5.000** | «Lo que sobra no se pierde: queda a favor.» | C-13 cuenta con saldo a favor | 1:00 | C-14 |
| C-14 | RECEP | Turno de hoy atendido sin cerrar | Inicio › «Turnos atendidos sin cerrar» › **Cerrar turno** › **Registrar prestación**: «Qué se realizó» = Radiografía periapical | — | Prestación de 12.000 vinculada al turno; el turno queda cerrado | 0 → **12.000**; a favor 5.000 | «Ningún turno atendido queda sin explicación.» | — | 1:00 | C-15 |
| C-15 | RECEP | — | **Registrar pago**: medio «Saldo a favor (disponible $ 5.000,00)» | 5.000 | Uso de saldo registrado | 12.000 → **7.000**; a favor → **0**; caja sin cambio | «Usar el saldo a favor no es dinero nuevo.» | — | 0:45 | C-16 |
| C-16 | RECEP | — | **Registrar pago**: Tarjeta | 7.000 | Cuenta en cero | 7.000 → **0** | «Cuenta saldada.» | C-16 cuenta en cero | 0:30 | C-17 |
| C-17 | DRA | Turno P3 D 11:00 | Marcar atendido el turno de Sofía Ledesma | — | Atendido, pendiente de cerrar | — | — | — | 0:20 | C-18 |
| C-18 | RECEP | P3 con Plan 100 | Ficha de P3 › **Prestaciones** › **Registrar prestación**: Limpieza dental, profesional Dra. Méndez (aviso de cobertura) | — | Paciente 6.000; cobertura 14.000 | P3: 0 → **6.000** | «El convenio reparte: coseguro al paciente, el resto a liquidar.» | C-18 prestación con cobertura | 1:00 | C-19 |
| C-19 | RECEP | — | **Cuenta** › **Registrar pago** efectivo | 6.000 | — | P3: 6.000 → **0** | — | — | 0:30 | C-20 |
| C-20 | RECEP | — | `/cash` | — | «Total cobrado en pesos» 48.000; «Saldo a favor aplicado» 5.000; movimiento del saldo a favor «No suma» | Caja D: **48.000** | «La caja separa dinero nuevo de saldo aplicado.» | C-20 caja del día | 0:45 | C-21 |
| C-21 | RECEP | — | `/liquidations` › **Nueva liquidación**: «Cobertura» Obra Social Demo, «Desde» D-5, «Hasta» D › **Armar liquidación** | — | 2 prestaciones, reclamado 21.000 | Cobertura: 21.000 reclamados | «Las prestaciones cubiertas del período, una sola vez.» | C-21 liquidación | 1:00 | C-22 |
| C-22 | RECEP | Borrador | **Marcar como presentada**; Consulta › **Aprobar**; Limpieza › **Débito**: «Lo que aprobó la cobertura», «Motivo del débito»; **Registrar pago**: «Importe recibido», «Referencia (opcional)» | 12.000, «Falta firma del afiliado»; 19.000, «OSD-0001» | Aprobado 19.000, debitado 2.000; liquidación pagada | Caja D sigue en 48.000 | «El pago de la obra social no es caja del día.» | C-22 liquidación pagada | 1:30 | C-23 |
| C-23 | ADMIN | Perfil «Admin» | `/admin/audit` | — | Filas legibles: turno confirmado, nota, prestaciones, pagos, liquidación; sujeto y autor | — | «Quién hizo qué y a quién; no se puede modificar.» | C-23 auditoría | 1:00 | C-24 |
| C-24 | ADMIN | — | `/admin/backups` › **Generar backup ahora** | — | Backup completo en segundos (tiempo a medir) | — | «Copia de base y archivos, con checksum.» | C-24 backups | 0:45 | Bloque extendido o cierre |

Total estimado del bloque C: 18 min 30 s.

## Bloque extendido por capítulos (≈ 25 min)

| ID | Rol / cuenta | Precondición | Ruta y acción | Valores | Resultado esperado | Importes / estado | Narración | Captura | Duración |
|---|---|---|---|---|---|---|---|---|---|
| E-01 | RECEP | P2 debe 10.000 | Ficha de P2: el mensaje del equipo; **Cuenta** › **Registrar pago** Moneda Dólares, efectivo | US$ 10 (cotización 1.000) | «US$ 10,00 · Efectivo» con conversión desplegable | P2 10.000 → 0; caja D 48.000 → 58.000 y «En dólares» US$ 10 | «Se guarda la cotización del momento.» | E-01 | 1:30 |
| E-02 | RECEP | — | `/settings` › **Consultorio: cotización del dólar** | 1.050 | Nueva vigente; historial paginado | Pagos anteriores no cambian | — | — | 0:45 |
| E-03 | RECEP | — | `/patients/import` › **Bajar plantilla**; cargar `pacientes-demo.csv` | — | Vista previa: 2 válidas, «ya existe» y «falta el apellido» | Pacientes 5 → 7 | «Importar solo lo válido.» | E-03 vista previa | 2:00 |
| E-04 | RECEP | Turnos D+1 | `/reminders` (elegir D+1; el valor por defecto depende de Configuración) › **Generar los que faltan** | — | Valentina con **Enviar por WhatsApp**; Tomás con **Llamar** y **Marcar avisado** | — | «WhatsApp se abre con el mensaje; no se envía solo.» | E-04 recordatorios | 2:00 |
| E-05 | RECEP | — | Valentina › **Confirmó** | — | Turno D+1 confirmado en la agenda | — | — | — | 0:40 |
| E-06 | RECEP | — | Agenda D+1 › turno de Tomás › **Cancelar turno** con motivo; filtro «Todos los estados»; **Reactivar turno** | «Avisó que no viene» | Cancelado y luego pendiente; su aviso se descarta | — | «Cancelar no borra; se puede reactivar.» | — | 1:30 |
| E-07 | RECEP | — | Agenda: arrastrar el turno de Valentina a otra hora libre del mismo día › **Reprogramar** | — | Pendiente de nuevo (estaba confirmado) | — | — | — | 1:00 |
| E-08 | RECEP | — | Agenda: **Nuevo turno** a DR a las 15:00 de D+1 | — | Advertencia fuera de horario y casilla «Dar el turno igual» | — | «El horario es una advertencia; las vacaciones bloquean.» | E-08 | 1:00 |
| E-09 | RECEP | — | `/professionals` › Dr. Ortiz › **Nueva excepción** Vacaciones en D+2 | — | Avisos en la fila «Avisos» de la agenda | — | — | — | 1:30 |
| E-10 | RECEP | — | `/reports`: «Desde» D-5, «Hasta» D › **Ver**; pestañas; **Exportar CSV** | — | Cobranzas 61.000; prestaciones paciente 61.000 y cobertura 21.000 | Ver data-plan | «Tablas exportables a Excel.» | E-10 | 2:00 |
| E-11 | ADMIN | — | `/admin/users` › **Nuevo usuario** con dos roles (Administrador y Odontólogo) | — | Permisos = unión | — | «Un usuario, varios roles.» | — | 1:30 |
| E-12 | ADMIN | — | `/settings`: Consultorio: datos, recordatorios, archivos y sesiones; Consultorio: módulos (apagar y prender Coberturas) | — | Desaparecen y vuelven Coberturas y Liquidaciones | — | «Configurable sin tocar el servidor.» | E-12 | 2:00 |
| E-13 | ADMIN | — | `/admin/backups` › **Backup automático**: Cada 12 horas desde las 02:00, conservar 5 diarios › **Guardar** | — | «Próximo automático» actualizado | — | — | — | 1:00 |
| E-14 | Cualquiera | Celular o F12 vista móvil | Menú ☰, Inicio, Agenda (lista), ficha | — | Sin scroll horizontal; Ayuda dentro del menú | — | — | E-14 celular | 1:30 |
| E-15 | Cualquiera | — | `/settings`: tema oscuro, orden del menú (cada sección por separado), pantalla al entrar | — | Cambios inmediatos | — | — | — | 1:00 |
| E-16 | ADMIN | **Último paso de la demo** | Backups: **Generar backup ahora**; RECEP crea el paciente «Marcador Restauración» (DNI 99000098); DRA sube `consentimiento-demo.pdf` a P1; ADMIN › **Restaurar** el backup, escribir RESTAURAR | — | Pantalla de mantenimiento; al volver, el marcador y el PDF ya no están; «Restauración desde backup» en auditoría | Todo vuelve al momento del backup | «Restaurar de verdad, no solo generar un archivo.» | E-16 restauración | 3:00 |

La duración debe medirse en el entorno de ensayo. Las sesiones creadas después del backup dejan de existir: si una ventana muestra el login, volver a ingresar.

## Apéndice: negativos, alternativas y operaciones que interrumpen la demo (≈ 10 min)

Casos propuestos, pendientes de nueva ejecución en el destino. Detalle reproducible en [manual-test-plan.md](manual-test-plan.md#accesos-negativos-por-api).

| ID | Caso | Cómo mostrarlo en la interfaz | Resultado esperado | Interrumpe la demo |
|---|---|---|---|---|
| N-01 | Credenciales inválidas | Login con clave errónea | «Usuario o contraseña incorrectos» (401) | No |
| N-02 | Documento duplicado | Nuevo paciente con DNI 99000001 | Aviso con «Ver el paciente existente» (409 `DUPLICATE_PATIENT`) | No |
| N-03 | Turno superpuesto | Nuevo turno a la Dra. Méndez en D+1 10:00 | «El profesional ya tiene un turno de 10:00 a 10:30» (409) | No |
| N-04 | Fuera de disponibilidad | Turno a DR a las 15:00 | Advertencia confirmable (422 `SCHEDULE_WARNINGS`); con vacaciones, rechazo salvo override del admin | No |
| N-05 | Datos incompletos | Nuevo paciente sin apellido | Error en el campo (400 `VALIDATION_ERROR` por API) | No |
| N-06 | Recepción y admin puro leen la historia | Por API, ver plan de pruebas; en la interfaz no existe la pestaña | 403 `FORBIDDEN` | No |
| N-07 | Sesión vencida | Configurar «Cerrar la sesión tras» 15 minutos y esperar; o forzarlo fuera de cámara | Vuelve al login (401) | Sí: hay que volver a ingresar |
| N-08 | Anulación no permitida | Intentar **Anular** la limpieza de P3 ya liquidada | «La prestación está en una liquidación…» (422 `IN_LIQUIDATION`) | No |
| N-09 | Anulación de otro día por recepción | Requiere una prestación registrada otro día: en un escenario recién cargado no se puede mostrar | 403 `VOID_WINDOW_CLOSED` para recepción; el admin sí puede | No aplicable el día de la carga |
| N-10 | CSV inválido | Importar un CSV con solo dos columnas | «Faltan columnas en el encabezado…» (422) | No |
| N-11 | Archivo rechazado | Subir `archivo-invalido.txt` | «Solo se aceptan archivos PDF, JPG o PNG» (415) | No |
| N-12 | El odontólogo intenta cobrar o anular | Por API | 403 `FORBIDDEN` | No |
| N-13 | Restauración | Siempre al final (E-16) | Reemplaza todos los datos | Sí |

No enviar comunicaciones a los teléfonos de las fixtures. Las duraciones son estimaciones del guion, no mediciones del destino. El escenario de recuperación requiere una sola instancia de backend y se ejecuta al final; si falla, seguir [el procedimiento persistente](../backup-recovery.md).
