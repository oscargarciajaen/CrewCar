# AGENTS.md — CrewCar

## 1. Identidad y objetivo del proyecto
CrewCar es una aplicación web mobile-first que conecta a particulares, aficionados al motor, talleres y vendedores para localizar, publicar, comprar o intercambiar recambios de coche con información técnica y contacto entre usuarios.

El objetivo del MVP es permitir:
- Registro, inicio de sesión y perfiles.
- Publicación, consulta y búsqueda de anuncios de recambios.
- Filtros técnicos por marca, modelo, año y referencia/OEM cuando esos campos estén disponibles en el modelo acordado.
- Mensajería privada entre comprador y vendedor.
- Implementación de un mapa común en el se muestren los usuarios activos, filtrable por amigos y bloqueable.


Quedan fuera del alcance inicial, salvo decisión aprobada en una issue: pagos en línea, gestión logística, aplicación nativa Android/iOS y decodificación automática del VIN.

## 2. Arquitectura y estructura
El repositorio contiene dos proyectos npm independientes:
- `client/`: frontend React con Vite.
- `server/`: backend Node.js con Express y Mongoose.
- MongoDB Atlas es la base de datos.
- El frontend se despliega en Vercel y el backend en Render, según la propuesta.

Respeta la estructura que exista realmente. Antes de crear archivos o carpetas, inspecciona el árbol y los `package.json`; no supongas que una carpeta ya existe.

En `server/src/`, utiliza la separación existente o acuerda con el equipo una organización coherente para:
- `routes/`: definición y montaje de endpoints.
- `controllers/`: recepción de peticiones, coordinación y respuestas HTTP.
- `models/`: esquemas y modelos Mongoose.
- `middlewares/`: autenticación, autorización, validación y tratamiento transversal.
- `config/`: conexión a MongoDB y configuración del servidor.
- `services/` (si existe o se aprueba): lógica de negocio e integraciones externas, incluida la moderación asistida por IA.

No dupliques lógica de negocio en rutas y controladores. Mantén los componentes React, páginas, hooks y servicios API en las ubicaciones que ya use `client/`; inspecciona antes de decidir una nueva convención.

## 3. Metodología obligatoria
Carga y aplica siempre la skill `metodo-dawfs` de `.opencode/skills/metodo-dawfs/SKILL.md`
antes de diseñar, implementar, dividir trabajo en issues o depurar en este proyecto.
Si no puedes cargarla, avisa al estudio y espera a que esté disponible antes de
continuar con esa tarea.

Sigue el flujo de la issue:
1. Lee la issue y resume qué entiendes, sus criterios de aceptación y sus casos de error.
2. En decisiones de diseño, pregunta primero la propuesta del equipo con `[PREGUNTA]`, presenta opciones con `[ALTERNATIVAS]` y espera la elección `[DECISIÓN]`.
3. Propón un plan `[PLAN]` con archivos afectados, pasos y verificaciones.
4. Espera aprobación antes de editar. Implementa en cambios pequeños y revisables.
5. Comprueba el resultado con `[COMPROBACIÓN]`, incluyendo pruebas y linter aplicables.
6. Si falla algo, investiga la causa antes de modificar código.
7. No se sube código que falle.

Registra en `DECISIONES.md` las decisiones arquitectónicas importantes cuando corresponda. No inventes decisiones ni atribuyas al equipo elecciones que no haya tomado.

## 4. Stack y convenciones
- JavaScript con módulos ES (`import` / `export`), salvo que el repositorio ya tenga una decisión distinta aprobada.
- React + Vite en cliente; Node.js + Express en servidor.
- MongoDB Atlas + Mongoose.
- React Router para navegación, si está instalado y configurado.
- bcrypt para hash de contraseñas y JWT para autenticación, según la propuesta.
- Jest y Supertest para pruebas de backend, según la propuesta. Comprueba qué herramientas de test están realmente configuradas en cada proyecto antes de usarlas.
- Explica decisiones y resultados en español.
- Escribe nombres de variables, funciones, clases, rutas, identificadores y mensajes de commit en inglés.
- Sigue el estilo del código existente. Usa como referencia el componente/módulo más cercano y consistente; no impongas un estilo nuevo sin aprobación.

## 5. Comandos y verificación
Los proyectos `client/` y `server/` son independientes. Antes de ejecutar comandos:
1. Lee el `package.json` de la carpeta afectada.
2. Comprueba los scripts disponibles y utiliza sus nombres exactos.
3. No inventes scripts como `test`, `lint` o `build` si no existen.
4. Usa `npm ci` para instalación limpia cuando haya `package-lock.json`; no regeneres lockfiles sin aprobación.

Arranque habitual previsto: ejecutar el script de desarrollo del cliente desde `client/` y el del servidor desde `server/`, en terminales separadas. Confirma los nombres exactos de los scripts en cada `package.json`.

Las pruebas deben estar junto a la convención existente del proyecto. Si aún no hay convención, propone una antes de crearla. Cada cambio de API debe probar:
- Al menos un caso correcto.
- Al menos un caso de error relevante para la issue o una denegación de permisos.
- Validación de entrada y códigos/respuestas HTTP coherentes.

No afirmes que una comprobación ha pasado si no la has ejecutado. Indica el comando exacto y el resultado observado. No ocultes pruebas fallidas.

## 6. Configuración y entorno
- El servidor utiliza `PORT`, con valor predeterminado `3000`.
- Vite utiliza normalmente el puerto `5173`, salvo configuración existente.
- La conexión a MongoDB se obtiene de `MONGODB_URI` en `server/.env`.
- La API debe exponer `GET /api/health`: responde `200` cuando la base de datos está disponible y `503` cuando falla la conexión, de acuerdo con los requisitos del módulo.
- Mantén `server/.env` y cualquier archivo con secretos fuera del repositorio y fuera de los mensajes al agente.
- En `.env.example` incluye solo nombres de variables y valores ficticios/de ejemplo, nunca credenciales reales.
- No leas, muestres, copies, registres ni incluyas en commits archivos `.env`, claves privadas, tokens, credenciales ni datos personales reales. Si necesitas conocer una variable, pregunta por su nombre o usa `.env.example`; no solicites su valor secreto.

## 7. Seguridad, privacidad y permisos
Carga y aplica `security-best-practices` siempre que el cambio afecte a entradas de usuario, autenticación, autorización, sesiones, anuncios, chats, ubicación, amistades, moderación o datos almacenados.

Reglas obligatorias:
- Valida y normaliza los datos en el servidor; la validación del cliente nunca sustituye a la del servidor.
- Comprueba autorización en cada operación y para cada recurso. Estar autenticado no implica poder leer, modificar o borrar cualquier anuncio, perfil o conversación.
- Evita IDOR: comprueba que el usuario puede acceder al recurso identificado por cada ID.
- Guarda contraseñas únicamente mediante hash seguro con bcrypt; nunca las devuelvas en respuestas ni las registres.
- Verifica JWT, expiración y claims necesarios en el servidor. No confíes en roles o IDs enviados por el cliente.
- No expongas información privada de perfiles, chats o ubicación. Implementa el mínimo dato necesario y respeta los controles de visibilidad aprobados.
- Limita intentos y abuso en autenticación, mensajería y endpoints sensibles cuando el diseño lo contemple.
- Evita inyección NoSQL: no pases objetos de entrada sin validar directamente a filtros/operadores MongoDB.
- Evita XSS: trata mensajes y contenido de anuncios como texto no confiable; no uses HTML sin sanitización justificada.
- Usa middleware centralizado de errores. No devuelvas stack traces, secretos ni detalles internos en producción.
- Configura CORS y cabeceras de seguridad según los orígenes y despliegues reales; no uses comodines con credenciales.
- No registres contraseñas, tokens, contenido privado de chats ni datos personales innecesarios.
- Usa exclusivamente datos ficticios en demos y pruebas.

### Ubicación y mapa
- Solicita/almacena solo la precisión de ubicación necesaria para la función acordada.
- No muestres ubicación exacta ni estado en línea si el usuario ha elegido ocultarlos.
- Comprueba permisos de amistad/filtros en servidor, no solo en la interfaz.
- No publiques claves restringidas de Google Maps en el repositorio; configura restricciones y variables según la documentación oficial.

## 8. MongoDB y modelos
Carga `mongodb-schema-design` al diseñar o modificar modelos, índices, relaciones o consultas MongoDB.

Diseña desde los patrones de acceso de la aplicación, no copiando tablas relacionales. Evalúa embedding frente a referencias según tamaño, frecuencia de acceso y crecimiento. Evita arrays ilimitados (por ejemplo, mensajes o amistades dentro de un único documento). Define índices solo para consultas reales y comprueba su coste.

No decidas unilateralmente el esquema definitivo de usuarios, vehículos, piezas, anuncios, amistades, conversaciones, mensajes o alertas: presenta alternativas al equipo y registra la decisión importante.

## 9. Frontend, accesibilidad y experiencia
Carga `modern-web-guidance` antes de implementar o modificar HTML, CSS o JavaScript de cliente que afecte a interfaz, formularios, validación, accesibilidad, seguridad del navegador o rendimiento.

La interfaz es mobile-first y debe adaptarse a móvil, tablet y escritorio. Mantén formularios comprensibles, estados de carga/vacío/error, navegación por teclado, etiquetas accesibles y feedback claro. No sacrifiques accesibilidad por estética.

No añadas bibliotecas, componentes visuales, mapas ni servicios externos sin explicar su necesidad, coste y alternativa y obtener aprobación cuando suponga una nueva dependencia o integración.

## 10. Pruebas y calidad
Usa `webapp-testing` para comprobar una aplicación web local en navegador cuando la tarea requiera validación funcional visual o flujos de usuario y Playwright esté disponible. No la uses como sustituto de Jest/Supertest ni inventes que está instalado.

Prioriza pruebas para:
- Registro, login, expiración de sesión y permisos.
- Crear/editar/eliminar anuncios y búsqueda/filtros.
- Acceso privado a conversaciones y mensajes.
- Visibilidad de ubicación, estado en línea y amistades.
- Mensajes sospechosos, falsos positivos y mensajes normales para moderación IA.
- Respuestas 200/4xx/5xx y caída de MongoDB, incluido `GET /api/health`.

Usa datos ficticios y limpia los datos creados por las pruebas. No apuntes pruebas destructivas a producción.

## 11. Git y colaboración
- Una issue por tarea y una rama `feature/<número>-<tarea>` creada desde `develop`.
- Integra mediante Pull Request hacia `develop`, con revisión y aprobación de otra persona.
- `main` es la versión estable; recibe cambios desde `develop` al cerrar un sprint.
- No fusiones tu propio PR.
- El agente no ejecuta `git commit`, `git push`, `git merge`, no crea ni cierra PR/issues y no cambia ramas protegidas salvo petición explícita del usuario.
- Nunca hagas commit o push sin que te lo pidan expresamente.
- No sobrescribas, reviertas ni reformatees trabajo ajeno. Inspecciona `git status` y el diff antes de editar.
- Pregunta antes de añadir/quitar dependencias, cambiar contratos API, modificar modelos, alterar configuración de despliegue, borrar datos/archivos, tocar CI, AGENTS.md, skills o configuración común.
- Nunca desactives una prueba, regla del linter o protección para conseguir que pase una comprobación.

## 12. Límites de actuación
Siempre:
- Lee la issue y el contexto relevante antes de actuar.
- Explica qué archivos vas a cambiar y por qué.
- Trabaja en cambios pequeños.
- Mantén compatibilidad cliente/API y documenta cambios de contrato.
- Comprueba permisos antes de devolver información privada.

Pregunta antes de:
- Añadir dependencias o servicios externos.
- Cambiar modelos, endpoints, autenticación, permisos o formato de datos.
- Cambiar variables de entorno o despliegue.
- Borrar/modificar datos, migraciones o archivos ajenos.
- Cambiar reglas de GitHub, CI, configuración, AGENTS.md o skills.

Nunca:
- Leer o exponer secretos.
- Inventar requisitos, resultados de pruebas o decisiones del equipo.
- Hacer pagos reales, contactar usuarios reales o enviar mensajes externos.
- Usar datos personales reales en demos.
- Automatizar sanciones definitivas basándose solo en la clasificación de IA.
- Hacer commit/push/merge sin autorización explícita.
- No consultes sitios externos ni hagas peticiones a dominios que no sean localhost.
- Para probar el login usa solo http://localhost:PUERTO.
