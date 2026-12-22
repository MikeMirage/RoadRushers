# PRL Accounts · Cuentas, partidas y primera carrera

**Ámbito** · Web de Pocket Racing League en PRL Beta, Mirage Studios, París. Esta guía describe el trabajo en la rama de cuentas. Hay que comprobar el despliegue de Pages antes de anunciar una función. Los pasos de configuración externa que figuran aquí siguen pendientes salvo indicación expresa.

## Qué probar primero

En PRL Beta está habilitado el correo con contraseña y se ha desactivado temporalmente **Confirm email**. La rama incorpora el alta, la sesión, la copia opcional del invitado, el guardado privado y la clasificación de Libre. Para una prueba cerrada, usa dos correos de prueba controlados y contraseñas diferentes. Limita la invitación a personas conocidas. Una URL pública por sí sola no limita el alta. Antes de anunciar la beta, configura límites y protección antiabuso, o restringe las altas mediante invitaciones.

| Comprobación | Resultado esperado |
| --- | --- |
| A juega como invitado y crea su cuenta | Puede elegir copiar su progreso. La partida de invitado permanece en su navegador. |
| A entra desde otro dispositivo | Recupera alias, progreso, resultados y personalización guardados. |
| B entra en el mismo navegador tras salir A | B recibe exclusivamente su partida. Ninguna pestaña de A puede enviar cambios a B. |
| A y B terminan el mismo circuito de Libre | Cada piloto figura una vez con su mejor marca. Una mejora cambia el orden. Un tiempo peor conserva el anterior. |
| A pierde la conexión mientras B sigue jugando | La cola de A se sincroniza al volver la red. Una revisión remota distinta exige resolver el conflicto. |
| A abandona un alta tras crear el usuario | Al reintentar, se recupera la importación pendiente ligada al mismo usuario. Nunca se genera un segundo premio. |

Las partidas alojadas originalmente en el navegador de GitHub Pages están en otro origen. Una copia de invitado en el dominio nuevo solo puede leer su propio origen. No prometer migración automática desde el anterior. No usar usuarios reales, correos personales, enlaces de recuperación ni copias de partidas en informes, capturas o repositorios.

## Entrada móvil y primera experiencia

1. **Jugar** abre directamente el primer duelo, con una opción de coche preseleccionada. Mantener el logo, el coche y una acción principal en vertical. Dejar **Iniciar sesión** y **Crear cuenta** visibles. Una sesión recuperada continúa donde estaba el piloto. Respetar enlaces de circuitos y las devoluciones de autenticación.
2. **Invitado**. Tras el duelo y la parrilla de ocho, aprovechar la pausa del regalo para ofrecer guardar la partida y crear una cuenta. Incluir **Ahora no**. Si decide registrarse, ofrecer copiar el progreso antes de continuar. Si ya tiene un perfil remoto, conservar ambas copias hasta que elija. No sumar saldos ni convertir tiempos importados en marcas oficiales.
3. **Alta directa**. Crear el estado de bienvenida antes de dar ningún premio. Tras guardar el perfil y confirmar la entrega en servidor, mostrar la presentación del coche y permitir elegirlo para el duelo. Continuar el tutorial desde el paso guardado. Ofrecer banner y alias más adelante. Entrar en una cuenta existente nunca reinicia el tutorial.
4. **Cuenta**. Mostrar último estado de sincronización, opción de reintentar, identidades vinculadas, salida, exportación y eliminación. Mantener operativa la partida local durante una caída de red. En un dispositivo compartido, ofrecer retirar los datos locales al salir tras confirmar el guardado o conservar una copia pendiente.

En `src/main.js`, el parámetro `abrir=perfil` omite la entrada de bienvenida. Al volver del alta, usar la raíz para quien esté en el tutorial. En `src/rally-welcome.js`, la secuencia comienza con `duel → grid → gift → cup1`. `beginNewDriver` reinicia inventario y saldo. Revisar también `validateWelcome`, `welcomeView`, la elección del rival, las metas de clasificación y el premio que entrega la parrilla.

### Pack de fundador pendiente de decisión

**Propuesta de Miquel** · Créditos, gemas y Júlia QV. Faltan cantidades, periodo, condición de elegibilidad y tratamiento de quienes ya tengan el coche. Hasta definirlos, la invitación puede ofrecer guardar el progreso. Evitar prometer un premio que aún no se puede reclamar.

| Coche | Identificador en partida | Modelo gráfico |
| --- | --- | --- |
| Silver S15 | fairwind | s15 |
| Borough K | borough | borough |
| Júlia QV | bambino | julia |

Para la entrega definitiva, crear un registro de derechos en esquema privado con clave única por cuenta y campaña. Resolver la identidad mediante la sesión validada en servidor. En una transacción comprobar elegibilidad, asignar una única vez, actualizar la revisión del perfil y devolver el mismo recibo en reintentos. Proteger los campos concedidos frente a restauraciones de instantáneas antiguas. Si un coche ya fue concedido, la cinemática puede repetirse sin duplicarlo. Durante la beta sin correo verificado, un usuario puede crear varias cuentas. Posponer premios de valor permanente hasta implantar controles de titularidad y abuso.

## Antes de habilitar Google o Apple

**Bloqueo de identidad** · Supabase [da por confirmado el correo al desactivar la verificación](https://supabase.com/docs/guides/auth/general-configuration) y puede [vincular automáticamente identidades con el mismo correo](https://supabase.com/docs/guides/auth/auth-identity-linking). El campo de confirmación de los usuarios de esta beta no acredita posesión del buzón. Mantener desactivados los proveedores sociales y la vinculación manual mientras exista ese riesgo.

- Registrar el intervalo y el conjunto de cuentas creadas sin prueba de correo en un registro interno restringido. Antes de abrir OAuth, reactivar la confirmación y verificar las cuentas anteriores mediante un desafío de correo de un solo uso, con caducidad y comprobación de la sesión original. Evitar equiparar una sesión abierta a la posesión del correo.
- Para cuentas pendientes o disputadas, aislarlas de la vinculación automática. La vía más clara para producción es un proyecto separado con confirmación obligatoria y migración controlada de partidas verificadas. Si se reutiliza el proyecto, resolver todas las colisiones en Auth antes de habilitar OAuth. Ocultar un botón en la interfaz es insuficiente.
- No fusionar por alias, correo escrito, identificador enviado por el cliente ni metadatos modificables. Si ya existen dos pilotos, pedir prueba de acceso a ambos y conservar las partidas separadas hasta una decisión explícita. Evitar copiar automáticamente inventario o premios entre cuentas.

### Destinos y proveedores

| Dónde | Acción prevista |
| --- | --- |
| Supabase → Authentication → URL Configuration | Usar `https://pocketracingleague.com/` como Site URL. Autorizar retornos exactos al origen principal. Para Pages se propone `https://pocketracingleague.com/?auth=callback` y `https://pocketracingleague.com/?auth=recovery`. Validar ambos en el entorno de pruebas. |
| Google Auth Platform | Configurar marca, público y usuarios de prueba. Crear cliente de aplicación web. Origen JavaScript `https://pocketracingleague.com`. Copiar literalmente desde Supabase el callback del proveedor con forma `https://<referencia>.supabase.co/auth/v1/callback`. Pedir solo identidad básica y correo. Guardar credenciales en el panel de Supabase. [Guía de Google](https://supabase.com/docs/guides/auth/social-login/auth-google). |
| Apple Developer | Configurar Sign in with Apple para el App ID principal y asociar el Services ID web. Registrar dominio y URL de retorno de Supabase. Firmar el secreto fuera del navegador a partir de la clave privada. Rotarlo antes de seis meses y comprobar el acceso después. [Guía de Apple](https://supabase.com/docs/guides/auth/social-login/auth-apple). |
| Dominio y navegador | Iniciar y terminar cada flujo en el dominio canónico. Los dominios secundarios redirigen allí antes de iniciar la sesión. En escritorio, ejecutar OAuth en la ventana superior, fuera del iframe del simulador. |

En `web/beta/client.js` la detección automática de sesión desde URL está desactivada. Para OAuth web, usar [PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow). Iniciar con `signInWithOAuth` y un retorno fijo. Canjear `code` una sola vez mediante `exchangeCodeForSession` desde el mismo navegador y origen antes de iniciar el juego. Limpiar los parámetros de autenticación con `history.replaceState`, conservar solo destinos internos permitidos y tratar cancelación, caducidad y regreso desde Safari o una webapp sin el verificador. No reenviar códigos a analítica ni escribirlos en registros.

Desde Perfil, tras reautenticar, usar `getUserIdentities` y `linkIdentity` para añadir un proveedor al usuario actual. Confirmar que el identificador de cuenta no cambia al volver. Probar Apple con correo oculto. Solicitar alias al piloto en lugar de depender del nombre del proveedor. Antes de `unlinkIdentity`, verificar otro método de acceso funcional y pedir confirmación explícita. [Vinculación de identidades](https://supabase.com/docs/guides/auth/auth-identity-linking).

## Correo y preferencias

- **Acceso y recuperación**. Elegir un proveedor de [SMTP transaccional](https://supabase.com/docs/guides/auth/auth-smtp) y verificar el remitente. Propuesta de dirección `cuentas@pocketracingleague.com` con respuesta atendida. Configurar SPF, DKIM y DMARC según el proveedor, revisar registros existentes en Porkbun y preservar los MX. Evitar un segundo registro SPF para el mismo nombre. Probar entrega, rebote y recuperación en buzones controlados. Desactivar el seguimiento de enlaces de acceso. Para Apple, [registrar los remitentes del relay privado](https://developer.apple.com/help/account/capabilities/configure-private-email-relay-service/).
- **Novedades y correos corporativos**. Usar una lista independiente con consentimiento opcional y desmarcado. Registrar finalidad, versión del aviso, fecha y procedencia. Confirmar el buzón antes del primer envío. Permitir baja desde Perfil y desde cada mensaje. Suprimir envíos tras baja, rebote permanente o eliminación. El registro, los premios y el acceso al juego funcionan sin suscripción.
- **Decisiones externas**. La propiedad del proyecto debe designar remitente y buzón de soporte, escoger proveedor y presupuesto, configurar las consolas de Google y Apple y validar la política de privacidad, edades admitidas y retención antes de abrir el servicio. Nunca solicitar claves privadas por chat.

## Datos y soporte

- `web/beta/save.js` delimita el contenido de la copia. La tabla privada de pilotos guarda una instantánea versionada de hasta 512 KiB. No subir tokens, telemetría ni fantasmas dentro del guardado. `prl_save` compara la revisión recibida y `prl_load` lee la cuenta de la sesión. Tratar toda instantánea como entrada no fiable. En caso de conflicto, conservar ambas versiones antes de restaurar.
- La clasificación de Libre usa `prl_free_submit` y `prl_free_board`. Comunicar que otros pilotos autenticados ven alias, modelo, mejor tiempo y posición. Son marcas declaradas por el cliente. Reservar `prl_verified_best` al verificador de servidor. Ningún correo ni identificador privado debe aparecer en una clasificación.
- Para diagnósticos, registrar solo operación, código de error y referencia temporal. Evitar capturar contraseñas, URL de acceso, contenido de partidas o cuerpos de peticiones. Separar métricas agregadas de los datos imprescindibles para recuperar partidas.
- Para exportar o borrar, pedir reautenticación. Ejecutar operaciones administrativas en servidor. Revocar sesiones, controlar tokens aún vigentes, revisar objetos de almacenamiento y comprobar el borrado en cascada de perfil y marcas. Limpiar cachés y colas de la cuenta en el dispositivo y gestionar la baja externa de correo. Documentar la caducidad de copias de respaldo. [Gestión de usuarios](https://supabase.com/docs/guides/auth/managing-user-data).

Antes de ampliar la prueba, validar en Safari iOS, webapp instalada y Chrome móvil el alta con y sin importación, reconexión, conflicto entre dispositivos, sesión caducada y salida con dos pestañas. Al incorporar proveedores, añadir cancelación, correo ya ocupado, identidad distinta, correo oculto y pérdida del último método de acceso a la matriz de pruebas.
