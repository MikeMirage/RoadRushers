# Borrados duraderos y recuperación de competición

Entrega 15 implementada y verificada localmente: **720/720 pruebas de regresión y 3/3 escenarios de carga aprobados** en Node 24.22.3. La ruta operativa usa SQLite schema 3 vinculada a un registro separado de intenciones de borrado. El cliente, el protocolo HTTP v2, la física y la candidata móvil C12 no cambian. No se desplegó un servicio ni se migraron bases existentes.

## Invariantes

- Main contiene una fila `competition_metadata` con `journal_id` y `applied_sequence`. El journal contiene su identificador estable, `head_sequence` y `revocations(sequence, player_id)`. Cada piloto aparece como máximo una vez. No se almacenan nombres, tokens ni replay en ese registro.
- Las secuencias se asignan como `head + 1` en la transacción del journal después de comprobar duplicados. No se usa `AUTOINCREMENT` para inferir continuidad.
- El orden de bloqueos es main → journal. El borrado obtiene una transacción main, confirma primero la intención duradera en el journal y después aplica el prefijo pendiente completo. La purga de identidad, recibos, PB y ghosts y el avance de `applied_sequence` comparten el commit main. Solo entonces se confirma el borrado al cliente.
- Si la intención quedó confirmada y main falla, la siguiente operación reconcilia antes de utilizar datos. También debe hacerlo otra instancia ya abierta; arranque, autenticación, renovación y commit de un worker tardío no pueden omitir ese control. Un fallo de reconciliación impide continuar con datos antiguos.
- El journal debe existir, tener esquema/estructura válidos, coincidir con `journal_id` y alcanzar las secuencias conservadas por main y el manifiesto de copia. Nunca se crea uno vacío como recuperación de un archivo faltante.

Estos son dos commits coordinados mediante una intención duradera y su reaplicación; no se afirma atomicidad entre dos archivos SQLite en WAL. [Límite documentado de SQLite](https://www.sqlite.org/wal.html).

## Inicialización y arranque

Con Node 24 LTS, rutas privadas en disco local controladas por el operador y un calendario válido; no usar un sistema de archivos de red para WAL. La pareja persistente nueva requiere inicialización explícita y ambos archivos inexistentes. Los nombres no pueden coincidir entre sí ni con sus auxiliares SQLite (`-wal`, `-shm`, `-journal`):

```sh
node scripts/serve-time-attack.mjs --schedule /ruta/privada/retos.json \
  --db /ruta/privada/competition.sqlite \
  --journal /ruta/privada/deletions.sqlite --initialize
```

Para reiniciar la misma pareja, omitir `--initialize`; no cambiar de journal por conveniencia. Sin `--db`, el CLI mantiene su modo de laboratorio con una pareja temporal nueva. El transporte sigue restringido a loopback: esto no despliega un ranking público. El guard de reglas se ejecuta antes de cargar la simulación y crear archivos; `assertServingReady()` reconcilia antes de construir el servidor HTTP.

`legacyIsolated:true` se reserva para acceso histórico explícito; no sirve HTTP ni implica que se conozcan borrados anteriores. No existe adopción automática de schema 1/2 como una base protegida. Las bases históricas de 5187/5191 no se migran en esta entrega.

## Copia y restauración

El backup protegido usa `prl.competition-backup.v2`, schema 3. Conserva `journalId`, `appliedSequence` y `observedHeadSequence`; el journal **no se incluye** en la copia restaurable. Debe mantenerse independientemente y elegirse su versión vigente al recuperar.

Restore verifica primero los bytes, esquema, integridad, claves y conteos del archivo original. Exige un journal existente cuyo ID coincida y cuyo head alcance ambas referencias del manifiesto. Reconcilia únicamente la copia nueva en una transacción main. Como cambian bytes y filas, escribe `restore-receipt.json` (`prl.competition-restore.v1`) con procedencia, hash anterior, hash/conteos finales y secuencias aplicadas; no reutiliza el manifiesto original como si siguiera describiendo esos bytes. El arranque operativo vuelve a reconciliar borrados posteriores al restore.

Las copias v1/schema 2 solo se procesan con `--legacy-isolated`, sin afirmar reconciliación. Se preservan como material aislado; no pueden activarse en la nueva ruta operativa. [Herramientas y procedimiento](COMPETITION_RECOVERY.md).

## Límite de la garantía

La protección exige conservar el journal vigente. Integridad, continuidad, ID y watermarks detectan ausencia, daño y retrocesos por debajo de referencias conocidas; **no prueban que un journal coherente sea el más reciente**. Un tramo perdido que quede por encima del watermark de una copia antigua, o el rollback conjunto de main y journal, necesita un checkpoint independiente fiable para detectarse. No se presenta el almacenamiento local como sustituto de backup externo, monitorización ni operación de recuperación del alojamiento.

Los identificadores mínimos del journal también requieren una política de acceso y conservación. No se purgan automáticamente: descartar revocaciones mientras existan copias que puedan reactivar esos pilotos rompería la protección. Este cambio no establece una retención legal, no resuelve derechos/contactos y no habilita la competición pública.

## Evidencia

La suite completa pasó **720/720**, sin fallos, cancelaciones ni omisiones; 23,78 s, Node 24.22.3 y SQLite 3.54.1, concurrencia de archivos de prueba 4. Las fuentes conservan sus hashes antes/después. Incluye 10 pruebas del journal, 12 de consistencia ante fallos, 23 de recuperación, regresiones de almacenamiento/HTTP/calendario y el recorrido real del cliente con worker/SQLite. Los fallos se ejercitan con SQLite real: rollback tras intención confirmada, otra instancia ya abierta, bloqueo del journal, prefijo/watermark atómicos y archivos ausentes, incompatibles o solapados. No es una prueba de corte eléctrico. [Log](../../artifacts/production-week/iteration-15-deletions/tests.log), [comando y hashes](../../artifacts/production-week/iteration-15-deletions/tests-run.json).

Los tres escenarios de carga —ráfaga con nueva admisión tras drenar, cuota IP y cuerpos/plazos— pasan también sobre schema 3, con cierre y limpieza de los tres hijos sin terminación forzada. Es un ensayo breve del óvalo sintético en este Mac, sin medir capacidad pública ni móviles. [Informe](../../artifacts/production-week/iteration-15-deletions/load-report.json), [ejecución estable](../../artifacts/production-week/iteration-15-deletions/load-run.json).

La revisión independiente detectó y corrigió colisiones entre los nombres de main/journal y sus archivos auxiliares antes de la corrida final; no quedaron otros P0/P1 identificados en el alcance revisado. Los 27 pins de física y 148 del runtime coinciden. [Contratos](../../artifacts/production-week/iteration-15-deletions/contracts.json), [comprobación final](../../artifacts/production-week/iteration-15-deletions/final-check.json). Se preserva una [instantánea de fuentes anteriores a schema 3](../../artifacts/production-week/iteration-15-deletions/before-schema3/source-snapshot.json); no contiene las bases ni credenciales de los servicios existentes.
