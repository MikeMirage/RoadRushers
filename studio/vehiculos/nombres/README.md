# Nombres de los coches del taller

Miquel ha elegido **Silver S15**. Los demás nombres visibles siguen el mismo criterio de cambiar lo mínimo. Las referencias de diseño y los nombres de archivo se mantienen en los materiales de trabajo.

| Clave | Nombre público |
| --- | --- |
| apex | Evo Rally |
| stratos | Orbite HF |
| velo | Kobra 427 |
| raptor (coda) | Badlands R |
| c7-sport | Stingrai GT |
| s15 | Silver S15 |

El candidato c992 se presenta como Karrera 992 en su propio paquete. Las 54 claves, condiciones de desbloqueo, compras y parámetros de conducción se mantienen. Los textos públicos proceden del catálogo del juego y de P2. Las fichas internas de física siguen siendo las mismas.

La [prueba de nombres](nuevos/tests/vehicle-aliases.test.js) compara el selector y las fichas con el orden de claves y el comportamiento de cada coche. El [manifiesto](manifest.json) contiene las huellas previas y posteriores. Comprobar la revisión integrada desde la raíz del proyecto con `node studio/vehiculos/nombres/integrar.mjs --con-contrato --comprobar`.
