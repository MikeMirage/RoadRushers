# Recuperación de datos de competición

Entrega 15: backup y restauración local de **schema 3 protegido por un diario de borrados existente**. La candidata móvil sigue siendo C12; este trabajo no habilita online, cambia conducción ni constituye una política de conservación terminada. [Contrato del diario](COMPETITION_DELETION_JOURNAL.md) · [gate de operación](ONLINE_GATE.md).

## Contrato de uso

Requiere Node 24.12 o posterior; runtime comprobado: **24.22.3 LTS**. Las rutas y sus directorios padres deben estar bajo control del operador. Cada operación reclama un **directorio nuevo** privado (`0700`); sus dos archivos son `0600`. Se rechazan destinos existentes —incluso vacíos—, enlaces simbólicos finales y colisiones entre las familias SQLite de main y journal (`base`, `-wal`, `-shm`, `-journal`), incluidos alias por hardlink. El alias habitual `/tmp` → `/private/tmp` del padre es admisible. No se reemplaza una base en servicio.

El diario debe existir, ser compatible con el esquema admitido y estar en WAL. No se crea ni se sustituye al recuperar, y debe permanecer **fuera del archivo de backup y de la salida restaurada**. Las conexiones de lectura pueden crear o utilizar archivos auxiliares WAL/SHM; `readOnly` no promete ausencia de toda actividad física en esos auxiliares. Recovery no añade intenciones ni modifica las filas del diario.

`backup` usa la [API SQLite de Node](https://nodejs.org/download/release/v24.22.3/docs/api/sqlite.html#sqlitebackupsource-db-path-options) sobre una lectura fijada de main. Copiar únicamente el `.sqlite` de una base viva en WAL puede omitir commits; esa no es la técnica usada. Produce `competition.sqlite` independiente, en modo DELETE y sin sidecars requeridos, más `manifest.json` con formato **`prl.competition-backup.v2`**. El diario no viaja dentro del backup.

El manifiesto describe hash/tamaño de esa base, versión y digest SQL del esquema, conteos de las cinco tablas de negocio y `journal: {journalId, appliedSequence, observedHeadSequence}`. Se valida también la única fila de `competition_metadata`. El head observado puede superar lo aplicado por main: una intención de borrado ya confirmada no debe perderse porque aún no haya alcanzado el commit main. `createdAt` precede a la lectura fijada; es una marca conservadora del reloj local, no la hora del último commit ni un sustituto de las secuencias.

`restore` exige el diario existente correcto y un head que alcance tanto `appliedSequence` como `observedHeadSequence`. Primero verifica el manifiesto acotado, bytes/hash, esquema, integridad, claves foráneas, conteos y vínculo de la base original copiada. Después aplica las intenciones pendientes **solo a la copia nueva**, dentro de una transacción main que incluye la purga y el avance de su secuencia. El archivo archivado no se modifica.

La salida es `competition.sqlite` reconciliado más **`restore-receipt.json`**, formato `prl.competition-restore.v1`. El recibo contiene `source.manifestSha256` y `source.databaseSha256`, hash/tamaño/esquema y conteos finales, y `journal: {journalId, appliedSequenceBefore, appliedSequenceAfter, observedHeadSequence}`. No se reutiliza el manifiesto original para describir bytes alterados. El recibo acredita ese resultado inicial; no describe las escrituras que ocurran al ponerlo en servicio.

Los documentos no contienen tokens, nombres ni rutas del operador. La base contiene identidades seudónimas, hashes de acceso, retos, recibos, PB y ghosts; el diario conserva identificadores mínimos de pilotos revocados. Ambos son privados. Los permisos no son cifrado y SHA-256 **no autentica** una base y un manifiesto sustituidos conjuntamente. Tampoco se vuelven a verificar la física ni la autoría de todos los resultados durante restore.

## Procedimiento del operador

Ejemplos con rutas que deben sustituirse por las reales; los padres deben existir. Mantener backups y diario fuera de la web publicada, repositorios compartidos y logs. No seleccionar una copia antigua del diario por conveniencia.

```sh
node scripts/recover-time-attack.mjs backup \
  --source /ruta/privada/servicio/competition.sqlite \
  --journal /ruta/privada/revocaciones/deletions.sqlite \
  --destination /ruta/privada/copias/copia-001

node scripts/recover-time-attack.mjs restore \
  --backup /ruta/privada/copias/copia-001 \
  --journal /ruta/privada/revocaciones/deletions.sqlite \
  --destination /ruta/privada/recuperacion/ensayo-001
```

1. Conservar versión del código, contrato de reglas, calendario fechado y configuración del servicio fuera de la base. Confirmar espacio y acceso restringido. Una lectura prolongada puede retener páginas WAL mientras continúan las escrituras.
2. Ejecutar backup con el diario vigente. Conservar el conjunto únicamente si termina correctamente y existe su manifiesto final. Un cierre abrupto puede dejar una salida incompleta: aislarla y repetir con otro destino; no fabricar el manifiesto ni recrear un diario perdido.
3. Restaurar en un directorio nuevo. Comprobar recibo, hashes y conteos finales, identidad del diario y secuencias aplicadas. Los commits de juego posteriores al snapshot pueden perderse; reconciliar borrados no recupera esas partidas ni promete pérdida cero.
4. Si falta el diario, difiere su identidad, tiene huecos o está por debajo de las referencias conocidas, **no abrir la copia**. Obtener el diario válido por el procedimiento operativo, sin truncarlo, renumerarlo ni inicializar uno vacío. Además, verificar su vigencia con evidencia independiente: los watermarks locales no detectan todos los retrocesos conjuntos de main y journal.
5. Antes de activar, detener admisión y finalizar el proceso escritor. No usar `cp`/`mv` sobre la base activa ni dejar dos rankings divergentes atendiendo tráfico. Preservar la base anterior de forma restringida para diagnóstico.
6. Arrancar en loopback con la base de la salida restaurada, el **mismo diario vigente**, código revisado y calendario compatible; sin `--initialize`. Nunca arrancar contra la copia archivada. El almacén vuelve a aplicar borrados posteriores al restore antes de servir. Comprobar retos/ventanas, ranking, ghost e idempotencia de un recibo conocido sin crear una vuelta de prueba en el ranking real.
7. Registrar copia elegida, recibo, secuencias, commits posiblemente perdidos y verificaciones. Cualquier rollback exige parar de nuevo, usar el diario vigente y reconciliar antes de servir; no restaura un diario antiguo ni fusiona historiales. Crear futuros backups mediante la herramienta, no tratando la base de trabajo y su recibo inicial como archivo inmutable.

## Legado y límites

`--legacy-isolated` admite exclusivamente backups v1/schema 2 y es incompatible con `--journal`. Su restore produce un recibo con `journal: null`; **no reconcilia borrados y no puede usarse en HTTP**. No hay adopción automática de schema 1/2 ni instrucción operativa que permita evitar la protección. Las bases históricas de 5187/5191 no se migran ni se abren en esta entrega.

El diario confirma la intención antes del commit de purga main. Son dos commits coordinados con reaplicación, **no atomicidad entre dos SQLite en WAL**. Una cola de intenciones que falte por encima de todas las referencias conocidas, o el rollback simultáneo de ambos archivos, requiere un checkpoint independiente fiable para detectar el retroceso. Ese checkpoint, backup externo/cifrado, retención, monitorización y ensayo de desastre en alojamiento siguen pendientes. No purgar revocaciones mientras existan copias capaces de reactivar esos pilotos. No se promete RPO/RTO, eliminación en todos los archivos históricos ni privacidad pública cerrada.

## Comprobación de la entrega 15

**23/23 pruebas dirigidas de recovery pasan** con Node 24.22.3 sobre el contrato WAL final: 21 casos de recuperación/protección/CLI y dos nuevos de colisiones SQLite y hardlinks. Incluyen backup anterior al borrado → restore que elimina al piloto antes de abrir el almacén y conserva rival/auth/PB/ghost; diario ausente, ajeno, atrasado respecto al head observado, con huecos, y borrados nuevos aplicados al abrir la base restaurada. Conservan los controles de corrupción, esquema, bytes, destinos existentes, permisos, recibos e idempotencia.

La corrida final de integración pasó **720/720 pruebas**, sin fallos ni omisiones y con fuentes estables: [comando y hashes](../../artifacts/production-week/iteration-15-deletions/tests-run.json). También pasan los tres escenarios de [carga local sobre schema 3](../../artifacts/production-week/iteration-15-deletions/load-report.json). No se produjo una candidata nativa nueva. Todas las bases de prueba son temporales y sintéticas; no se operó sobre bases existentes.

## Evidencia histórica · entrega 13

Antes del diario protegido pasaron **27/27 pruebas dirigidas**: 13 de la recuperación schema 2 original, 13 del almacén y una E2E HTTP/worker. [Log histórico](../../artifacts/production-week/iteration-13-recovery/tests.log), [comando y hashes](../../artifacts/production-week/iteration-13-recovery/tests-run.json). Su caso de borrado mostraba que una copia antigua resucitaba al piloto: era un límite de aquella versión, no evidencia de protección actual.

La entrega 13 conservó los contratos y C12 sin rebuild, según su [comprobación histórica](../../artifacts/production-week/iteration-13-recovery/final-check.json). La implementación actual se comprueba por separado; no se atribuye el pase antiguo al esquema 3.

Fuentes: [módulo](../../server/time-attack-recovery.mjs), [CLI](../../scripts/recover-time-attack.mjs), [pruebas](../../tests/time-attack-recovery.test.js). [Estado general](../../README.md) · [contrato de almacenamiento/API](ONLINE_COMPETITION_CONTRACT.md).
