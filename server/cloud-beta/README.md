# PRL · Beta de cuentas y récords

Proyecto PRL Beta de Mirage Studios en París. Ya se aplicaron 001 y free_beta. En la web, ejecutar `npm ci`, `npm ci --prefix web/beta --ignore-scripts` y `npm run build -- --config vite.pages.config.js --base /`. La app nativa conserva su almacenamiento local. Ver [cuentas y datos](../../docs/PRL-ACCOUNTS.md).

La clasificación de Libre contiene marcas declaradas por clientes autenticados. Las partidas de invitado importadas no publican marcas retrospectivas. El registro con contraseña permite acceso sin verificar correo solo durante la beta. No conectar proveedores sociales sin resolver primero la titularidad de las cuentas.

La consulta de solo lectura permissions.sql devolvió cuatro comprobaciones positivas. Una llamada anónima a prl_load devolvió HTTP 401. El asesor de seguridad señala dos tablas sin políticas directas (privadas por diseño) y tres funciones SECURITY DEFINER accesibles a usuarios autenticados. Revisar siempre sus permisos y probar dos identidades reales antes de abrir la beta.

## Qué se puede comprobar

- Con PostgreSQL 18 en PATH, ejecutar `sh server/cloud-beta/check.sh`. Utiliza un directorio temporal, un socket local y dos identidades simuladas. El script de pruebas crea roles y un sustituto de auth.uid(). Nunca aplicar check.sql a un servicio real.
- Ejecutar `node --test tests/time-attack-verifier.test.js`. Los controles simulados reproducen las seis contrarrelojes del catálogo oficial. verified.mjs prepara los argumentos del procedimiento de récords. Estas pruebas son independientes de la prueba de SQL.
- La migración 001.sql requiere auth.users y auth.uid() de Supabase. Los usuarios autenticados pueden leer y actualizar su copia mediante prl_load y prl_save. Usar revisión cero solo para el alta. Un conflicto exige recuperar ambas versiones y conservar copia antes de elegir. Nunca reintentar a ciegas con la revisión remota.
- prl_board devuelve alias, identificador público, coche y tiempo, los 50 primeros y el entorno de la posición del piloto. Solo el servicio de verificación puede ejecutar prl_verified_best. El fantasma queda privado, desactivado por defecto. Borrar la cuenta elimina las filas asociadas.

## Antes de ampliar la beta

1. Proyecto de pruebas separado, correo confirmado y recuperación con SMTP. Probar los permisos reales con dos sesiones de Auth. La web solo recibe la clave publicable. Aplicar límites de uso y revisar el flujo de eliminación y privacidad antes de abrirlo.
2. En Perfil, mantener invitado y ofrecer registro e inicio de sesión. Separar almacenamiento por usuario. Proponer importar el guardado del móvil sin sustituir una partida existente. Serializar solo datos permitidos y versionados, sin tokens, cachés ni telemetría. Guardar tras metas, compras y cambios de taller, con cola offline por cuenta. El límite provisional es 512 KiB. Medir partidas avanzadas antes de fijarlo.
3. Servidor Node con identidad verificada, límites de tamaño y frecuencia, y trabajadores de verificación existentes. Usar el ID que declara la sesión verificada, nunca el del cuerpo. Enviar al procedimiento privilegiado únicamente la salida del verificador. Los guardados importados no prueban tiempos, inventario ni premios. Para carreras con mejoras, validar antes el inventario en servidor.
4. Separar referencias IA y tiempos de personas. Probar dos cuentas en dos móviles, cambio de líder, reconexión y conflicto, recuperación del perfil y baja. El primer piloto debe poder ver la nueva marca del segundo sin perder la suya.
5. Extender la verificación a los tramos modernos con salida, meta, física, reglamento y sectores equivalentes. Para rivales asíncronos, añadir autorización para compartir trazada, aspecto del coche al registrar la marca y borrado. Los rivales sin contacto conservan el tiempo. Si reaccionan a choques son simulaciones y deben identificarse como tales.
