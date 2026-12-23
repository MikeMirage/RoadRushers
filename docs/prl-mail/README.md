# PRL · Correo de pilotos

## Identidad de la alfa

Las plantillas principales están en [en](en). El fondo blanco conserva los colores originales del logo. La cabecera oficial Pocket Series (E1, vista lateral ortográfica) reúne el logo, PocketRacingLeague.com y los blísteres numerados del Badlands R y el Rosso 40. Las once plantillas comparten un único PNG de 1200 × 400 px. El asunto, el contenido, la acción y la ayuda funcionan incluso con imágenes bloqueadas. El azul del logo es #00A2E2, el rojo #E50812 y el azul oscuro #152B43. Para mantener el contraste, el botón lleva texto blanco sobre #005DC4. Usar frases breves, una sola acción y ninguna petición de contraseña por correo.

| Mensaje | Uso |
|---|---|
| alpha | Primer registro durante la alfa, con The Founders Edition anunciado para más adelante |
| registered | Bienvenida posterior a la alfa, sin oferta |
| reset-password, password-changed | Supabase Auth, enlace de un uso y aviso de seguridad |
| confirm-account | Reservado para cuando se active la verificación de correo |
| change-email, email-changed | Confirmación y aviso de cambio de correo, reservados para ese flujo |
| find-account | Respuesta de ayuda a petición del usuario. Nunca buscar ni revelar cuentas por alias |
| confirm-subscription | Doble confirmación voluntaria del club en Brevo |
| welcome, news | Solo suscriptores activos, tras completar el pie del remitente y comprobar la baja |

Regenerar los HTML con `node docs/prl-mail/build.mjs` tras editar `messages.mjs`. Los perfiles originales están en `docs/prl-mail/cars`. La imagen final está en `public/assets/prl/mail/pocket-series.png`. Para regenerarla usar `node docs/prl-mail/banners.mjs` desde la raíz con Playwright y Chrome instalados. Publicarla y comprobar el PNG por HTTPS antes de cargar las plantillas. Para campañas, configurar PRL_SENDER_NAME y PRL_SENDER_ADDRESS con los datos públicos aprobados y ejecutar `node docs/prl-mail/brevo.mjs en/news` o `en/welcome`.

## Bienvenida de registro

El proceso de servidor se entrega apagado. Tras probar en un entorno aislado, aplicar la migración `20261223000500_alpha_welcome_queue.sql` y programar `node server/cloud-beta/welcome.mjs` en un servidor privado. Requiere SUPABASE_SERVICE_ROLE_KEY y BREVO_API_KEY en su gestor de secretos. Nunca usar claves de la aplicación cliente. Definir PRL_ALPHA_START y PRL_ALPHA_END como instantes UTC con zona explícita, con inicio en la apertura de altas autorizadas para esta tanda. Habilitar con PRL_WELCOME=enabled solo tras verificar límites de envío, protección contra registros automatizados e imágenes públicas.

Cada ejecución procesa como máximo una cuenta nueva con primer guardado, fuera de la ruta de alta. No suscribe al club, no otorga premios y no envía al iniciar sesión. Con confirmación desactivada, Supabase puede marcar el correo como confirmado sin demostrar que el piloto controla el buzón. No incluir datos de partida. El estado accepted indica aceptación por Brevo. Revisar los estados review o claimed persistentes en el registro del proveedor antes de cualquier reintento. Suspender el proceso al cerrar la tanda. Para pasar a la bienvenida estándar hay que cambiar expresamente la plantilla y la ventana de elegibilidad.

## Archivo de localización en español

| Archivo | Asunto sugerido | Cuándo usarlo |
| --- | --- | --- |
| [confirmacion.html](confirmacion.html) | Confirma tu correo para jugar a PRL | Supabase Auth → Confirm signup, al reactivar la confirmación |
| [recuperacion.html](recuperacion.html) | Restablece tu contraseña de PRL | Supabase Auth → Reset password, tras implementar y probar el formulario de recuperación |
| [bienvenida.html](bienvenida.html) | Bienvenido a la parrilla de PRL | Una vez después de confirmar la suscripción voluntaria a novedades |
| [novedades.html](novedades.html) | PRL · El reto del Sáhara | Ejemplo de campaña para suscriptores activos. Revisar la pista y el texto antes de programarla |

## Remitente y DNS

1. Usar `support@pocketracingleague.com` para soporte, `accounts@pocketracingleague.com` para Auth y `club@news.pocketracingleague.com` para campañas. Verificar los remitentes en el proveedor elegido y definir la dirección de respuesta. Los nombres son propuestas.
2. En Porkbun copiar los registros exactos del proveedor. Configurar DKIM y SPF sin duplicar la política SPF de cada nombre. Conservar los MX y los registros web existentes. Configurar DMARC, revisar informes y verificar la alineación del remitente antes de endurecer la política. Si se habilita Apple, [registrar los emisores en su relay](https://developer.apple.com/help/account/capabilities/configure-private-email-relay-service/).
3. Configurar [SMTP de Supabase](https://supabase.com/docs/guides/auth/auth-smtp) con credenciales exclusivas en el panel. En [Email Templates](https://supabase.com/docs/guides/auth/auth-email-templates) pegar las dos plantillas de Auth conservando `{{ .ConfirmationURL }}`. Desactivar reescritura y seguimiento de enlaces. Usar el dominio principal HTTPS y la lista exacta de retornos de [PRL Accounts](../PRL-ACCOUNTS.md). La beta permite altas sin verificar el buzón. No asumir que una cuenta registrada habilita el envío de novedades.

## Lista voluntaria y baja

Usar una lista de campañas separada de Auth. Ofrecer una casilla opcional, sin marcar, y confirmar el buzón con un segundo paso. Registrar finalidad, versión del aviso, fecha y procedencia. Enviar la bienvenida solo tras esa confirmación. Respetar bajas, rebotes permanentes, quejas y eliminación antes de cada envío, incluidos los ya programados. Los premios y el acceso al juego son independientes de la suscripción.

En el proveedor de campañas sustituir `{{unsubscribe_url}}`, `{{sender_legal_name}}` y `{{sender_postal_address}}` por sus variables reales. Bloquear el envío si falta algún valor. La URL de baja será HTTPS, individual, sin correo visible y sin inicio de sesión. Añadir también las [cabeceras de baja en un clic](https://support.google.com/a/answer/81126?hl=es) en el proveedor, fuera del HTML.

```text
List-Unsubscribe: <https://DOMINIO-DE-LA-LISTA/baja/TOKEN-INDIVIDUAL>
List-Unsubscribe-Post: List-Unsubscribe=One-Click
```

## Prueba antes de activar

- Con buzones propios de prueba comprobar SPF, DKIM y DMARC en las cabeceras, respuesta y versión de texto simple. Revisar recortes y contraste en Mail de iOS, Gmail y Outlook, a 320 y 390 px, en claro y oscuro.
- Probar alta, recuperación, enlace caducado o reutilizado y regreso al juego en el mismo navegador. Confirmar que la contraseña nueva da acceso al perfil correcto. Evitar guardar enlaces reales en logs y capturas.
- Probar una cuenta sin consentimiento y otra suscrita. Solo la segunda recibe campañas. Darla de baja desde el pie y desde el cliente de correo. Comprobar que ninguna recibe la campaña siguiente y que ambas pueden seguir recuperando su contraseña.
