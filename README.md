# Grupo 3

Estudio que desarrolla una plataforma web para comprar, vender e intercambiar piezas y recambios de coche de forma técnica y segura.

## El problema

Encontrar recambios compatibles en plataformas generalistas es lento y expone a estafas, piezas incompatibles y tratos conflictivos. Nuestra plataforma ofrece un catálogo técnico con filtros por vehículo y una mensajería supervisada por IA que avisa a los moderadores de posibles fraudes.

## Equipo

| Integrante | Rol |
|---|---|
| Gonzalo Pérez González | Frontend Lead |
| Oscar García Jaén | Backend Lead |
| Laura Sánchez Manzanares | Database Manager |
| Ismael Íñiguez Toledo | QA y despliegue |

## Stack

MERN: React con Vite (frontend), Node.js y Express (backend) y MongoDB Atlas (base de datos). Despliegue en Vercel y Render.

## Cómo arrancarlo desde cero

Este README permite a cualquier persona del estudio, desde un clon limpio, instalar dependencias, ejecutar pruebas y linter, arrancar servidor y cliente, y ver la portada de «La cata».

### Requisitos previos

- [Node.js](https://nodejs.org/) (v20 o superior) y npm.
- Acceso a una instancia de MongoDB (local o MongoDB Atlas).

### 1. Clonar el repositorio

```bash
git clone <url-del-repositorio>
cd CrewCar
```

### 2. Configurar el servidor

Desde la carpeta `server/`:

```bash
cd server
cp .env.example .env
npm ci
```

Revisa `server/.env` y ajusta `MONGODB_URI` y `PORT` si es necesario. Por defecto el servidor escucha en el puerto `3000`.

### 3. Instalar el cliente

Desde la carpeta `client/`:

```bash
cd ../client
npm ci
```

### 4. Ejecutar pruebas y linter

En `server/`:

```bash
cd ../server
npm test
npm run lint
```

En `client/`:

```bash
cd ../client
npm test
npm run lint
```

Ambos deben terminar en verde y sin errores de linter.

### 5. Arrancar servidor y cliente

Necesitas dos terminales, una para cada proyecto.

**Terminal 1 — servidor** (desde `server/`):

```bash
cd server
npm run dev
```

Debes ver en la terminal:
- `MongoDB connected`
- `API listening on http://localhost:3000`

**Terminal 2 — cliente** (desde `client/`):

```bash
cd client
npm run dev
```

El cliente arranca en `http://localhost:5173`.

### 6. Verificar la portada de «La cata»

Abre en el navegador `http://localhost:5173`. Al cargar, la portada consulta `GET /api/health` y muestra siempre uno de estos mensajes (nunca una pantalla en blanco):

| Estado del servidor | Mensaje que se ve |
|---|---|
| `200` y MongoDB responde | La API responde y MongoDB también. |
| `503` (MongoDB no disponible) | La API responde, pero MongoDB no está disponible. |
| Express parado / error de red | No se ha podido consultar la API. |

También puedes consultar el endpoint directamente:

```bash
curl -i http://localhost:3000/api/health
```

Respuesta esperada cuando todo funciona: `200` y `{ "status": "ok", "db": "up" }`.

## Enlaces

- [Tablero del proyecto](https://github.com/users/oscargarciajaen/projects/4/views/1)
- [Contrato del equipo](docs/CONTRATO.md)
- [Propuesta](docs/propuesta/)
