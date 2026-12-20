# Trabajar en RoadRushers

Cada persona usa su propio clon fuera de Google Drive. El repositorio de referencia es MikeMirage/RoadRushers. La carpeta sincronizada contiene trabajo sin integrar y referencias Git que pueden no estar descargadas. No mezclarla entera ni compartir un directorio .git.

## De una tarea a una entrega

1. Abre una incidencia con criterio de cierre y asígnala a una persona. Acordad quién edita cada escena, modelo y recurso binario antes de tocarlo.
2. Desde un clon completo usa Node 24 y crea una rama corta desde main actualizado.

```sh
git fetch origin --tags
git switch -c feat/123-taller origin/main
npm ci
npm run dev
```

3. Usa prefijos feat, fix, docs o chore y un asunto que explique el cambio. Ejemplo `fix(garaje): conservar la selección al volver del taller`. Añade solo los archivos pertinentes. Evita credenciales, partidas, archivos de Drive y vídeos de seguimiento.
4. Ejecuta las mismas comprobaciones que la revisión automática.

```sh
npm test
npm run build -- --config vite.pages.config.js --base /RoadRushers/
```

5. Abre un pull request con la incidencia, cómo probarlo y una frase para el informe. Si hay interfaz, incluye evidencia sin información privada. Otra persona revisa y, con pruebas verdes, integra mediante squash. Cada integración en main publica la web. Para deshacerla usa git revert del commit integrado mediante otra rama y revisión.

La revisión por otra persona es un acuerdo de equipo. Cuando haya un segundo revisor, el administrador puede exigir un PR, una aprobación y el check validar en las reglas de main, además de impedir force push y borrado. No se han cambiado los permisos del repositorio.

## Versiones

- [Historial de hitos](CHANGELOG.md). Las candidatas C son referencias de producción. La versión de package.json es la base numérica. Un identificador de desarrollo no significa que se haya publicado en tiendas.
- Un responsable genera como máximo una etiqueta anotada por revisión validada de main. Ejecutar `node reporting/tag.mjs` para consultar la siguiente y añadir `--crear` para generarla localmente. Requiere Git y gh autenticado. Revisar con `git show --no-patch NOMBRE`. Publicar únicamente el nombre acordado mediante `git push origin refs/tags/NOMBRE`. Nunca mover, reciclar ni sobrescribir etiquetas.
- Reservar vX.Y.Z-rc.N para candidatas con evidencia de dispositivos y vX.Y.Z para una entrega aprobada. Al cerrar una versión, actualizar la base en un PR con changelog, lock y revisión de contratos. Incrementar parche para correcciones, menor para funciones y mayor para incompatibilidades.
- Para reproducir una versión, usar `git worktree add --detach ../prl-revision v0.2.0-dev.1` tras descargar las etiquetas y ejecutar npm ci allí.

## Pendiente técnico

El 20 de diciembre npm audit señaló Vite 8.3.5 como crítico. Mantener el servidor de desarrollo en localhost y evitar dev:mobile mientras se revisa la actualización. El cambio de lock afecta tanto al contrato móvil como al reglamento de contrarreloj. Revisar dependencias y compatibilidad en una rama específica antes de aprobar nuevas huellas. No regenerarlas automáticamente para hacer pasar los tests.

[Generación del panel y del vídeo](reporting/README.md)
