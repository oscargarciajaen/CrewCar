# Decisiones

2026-12-15 · sprint03-ver-y-editar-perfil · Seguridad de contraseña en registro
El servidor ahora valida y hashea la contraseña en `POST /api/auth/register` con la misma norma del cambio de contraseña: mínimo 8 caracteres, al menos una mayúscula y al menos un número o carácter especial. El cliente envía la contraseña en texto plano en la petición (requiere HTTPS/TLS en producción) y el servidor la hashea con bcrypt antes de guardarla; nunca se almacena ni devuelve texto plano.

2026-12-11 · sprint03-ver-y-editar-perfil · Edición de perfil y contraseña
El usuario eligió editar el `username` y la foto desde overlays en el HTML estático del perfil, pudiendo modificar solo los campos deseados. Se acordó `PATCH /api/auth/me` (actualización parcial) y `PATCH /api/auth/password` (actual + nueva validada en servidor con bcrypt).
Ayuda de la IA: revisó el contrato de auth, el modelo `User` y las convenciones de pruebas.

2026-12-15 · sprint03-ver-y-editar-perfil · Validación de registro y errores visibles
El usuario eligió que registro y cambio de contraseña compartan la norma de contraseña: mínimo 8 caracteres, al menos una mayúscula y al menos un número o carácter especial. Los errores de registro se muestran como `<p class="error-message" role="alert">` bajo cada campo, en rojo, validados en `input` y `blur`; el mensaje de éxito del servidor se muestra en verde menta encima del botón Confirmar.

2026-12-15 · sprint03-ver-y-editar-perfil · Edición de perfil (usuario, teléfono y foto)
El usuario eligió ampliar `PATCH /api/auth/me` para persistir `telefono` en MongoDB en lugar de guardarlo en `localStorage`, y comprimir/redimensionar la foto en el cliente con `canvas` antes de enviarla para no saturar el servidor. El cambio de contraseña se conecta desde el cliente a `PATCH /api/auth/password`, manteniendo bcrypt en el servidor y sin guardar datos de perfil en `localStorage`.
Ayuda de la IA: revisó el contrato de autenticación, el modelo `User`, el límite JSON de Express y las pruebas existentes de perfil.

2026-12-15 · amigos · Amigos, solicitudes y notificaciones
Se creó una página nueva `client/amigos.html` (redirigida desde el icono de dos personas en `perfil.html`) con buscador de usuarios registrados, tarjetas con botón "Añadir amigo", listado de amigos aceptados y notificaciones recibidas con botones Aceptar/Rechazar. En el backend se añadieron los modelos `Friendship` y `Notification` como colecciones separadas (evitando arrays ilimitados en `User`), y las rutas `GET /api/users?search=`, `POST /api/friends/request`, `GET /api/friends`, `GET /api/notifications` y `PATCH /api/notifications/:id/respond`, todas protegidas con `verifyToken`.
Ayuda de la IA: diseñó el modelo de datos y los controladores siguiendo el estilo existente.

2026-12-18 · amigos · Eliminar amistad
Se añadió la ruta `DELETE /api/friends/:userId` (protegida con `verifyToken`) para eliminar una amistad aceptada, borrando también las notificaciones relacionadas con esa amistad. En el frontend, cada tarjeta de "Mis amigos" incluye un botón de eliminar que abre un modal de confirmación personalizado ("¿de verdad quieres eliminar la amistad con 'usuario'?") antes de ejecutar la eliminación.
Ayuda de la IA: implementó el controlador, la ruta, el helper de API, el modal de confirmación y los estilos siguiendo el estilo existente.
