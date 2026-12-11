# Decisiones

2026-12-11 · sprint03-ver-y-editar-perfil · Edición de perfil y contraseña
El usuario eligió editar el `username` y la foto desde overlays en el HTML estático del perfil, pudiendo modificar solo los campos deseados. Se acordó `PATCH /api/auth/me` (actualización parcial) y `PATCH /api/auth/password` (actual + nueva validada en servidor con bcrypt).
Ayuda de la IA: revisó el contrato de auth, el modelo `User` y las convenciones de pruebas.
