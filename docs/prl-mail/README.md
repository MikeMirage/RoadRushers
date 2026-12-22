# PRL · Correo de pilotos

Material para configurar y probar. Ningún mensaje se envía al desplegar el juego. Las cuatro plantillas usan HTML independiente, texto legible sin imágenes externas, botones táctiles y estilos en línea. El asunto se configura por separado.

| Archivo | Asunto sugerido | Cuándo usarlo |
| --- | --- | --- |
| [confirmacion.html](confirmacion.html) | Confirma tu correo para jugar a PRL | Supabase Auth → Confirm signup, al reactivar la confirmación |
| [recuperacion.html](recuperacion.html) | Restablece tu contraseña de PRL | Supabase Auth → Reset password, tras implementar y probar el formulario de recuperación |
| [bienvenida.html](bienvenida.html) | Bienvenido a la parrilla de PRL | Una vez después de confirmar la suscripción voluntaria a novedades |
| [novedades.html](novedades.html) | PRL · El reto del Sáhara | Ejemplo de campaña para suscriptores activos. Revisar la pista y el texto antes de programarla |

## Remitente y DNS

1. Crear un buzón de soporte atendido. Proponemos `cuentas@pocketracingleague.com` para Auth y `club@news.pocketracingleague.com` para campañas. Verificar los remitentes en el proveedor elegido y definir la dirección de respuesta. Los nombres son propuestas.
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
