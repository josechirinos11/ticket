# Status - Sistema de Tickets Felman

## Estado del Proyecto: EN PROGRESO

## Resumen
Aplicación de escritorio **Electron** para gestión interna de tickets de soporte en la empresa Felman.
Se instala en el servidor y los usuarios la ejecutan mediante escritorio remoto (RDP).

## Arquitectura
- **Framework**: Electron (Node.js + Chromium)
- **Frontend**: HTML/CSS/JS Vanilla (SPA con router propio)
- **Backend**: Proceso principal de Electron con IPC handlers
- **Base de datos**: MySQL en `192.168.1.81:3306` (db: `almacen`)
- **Instalador**: electron-builder → NSIS `.exe` para Windows x64

## Credenciales DB
- Host: 192.168.1.81 | Port: 3306 | User: jose | DB: almacen
- (contraseña en database.js — variable de entorno recomendada para producción)

## Usuario Admin por defecto
- **Username**: `admin` | **Contraseña**: `admin123` | **Rol**: desarrollador
- Se crea automáticamente en el primer arranque si no existe

## Archivos del Proyecto

### ✅ Todos completados
- [x] `Status.md` — este archivo de seguimiento
- [x] `SQL.sql` — esquema completo de tablas
- [x] `package.json` — dependencias + config electron-builder (NSIS → C:\TicketFelman)
- [x] `main.js` — proceso principal Electron + IPC handlers + gestión de imágenes
- [x] `preload.js` — contextBridge (API segura renderer ↔ main)
- [x] `database.js` — pool MySQL + todas las consultas
- [x] `renderer/index.html` — shell HTML de la SPA
- [x] `renderer/css/main.css` — estilos completos (diseño tipo Jira)
- [x] `renderer/js/app.js` — lógica completa de la UI (login, dashboard, tickets, detalle, usuarios)
- [x] `.gitignore`

### ⏳ Paso final
- [ ] `assets/icon.ico` — reemplazar con icono real de la empresa (256x256 px)
- [ ] Ejecutar `npm install` en el directorio del proyecto
- [ ] Ejecutar `npm run build` para generar el instalador `.exe` en `/dist`

## Pasos para generar el instalador
```bash
cd "C:\jose chirinos\code\ticket Felman"
npm install
npm run build
# El instalador queda en: dist/Ticket Felman Setup 1.0.0.exe
```

## Tablas de Base de Datos
| Tabla | Descripción |
|-------|-------------|
| `tf_usuarios` | Cuentas de usuario (roles: usuario / desarrollador) |
| `tf_tickets` | Tickets de soporte con todos sus campos |
| `tf_ticket_historial` | Log de cambios de estado y feedback del desarrollador |

> Las tablas se crean automáticamente al iniciar la app por primera vez (via `database.js → init()`).
> También disponibles en `SQL.sql` para ejecución manual.

## Funcionalidades Implementadas
- Login con usuario/contraseña (bcrypt)
- **Roles**: `usuario` (crea tickets) | `desarrollador` (gestiona todos + cambia estado + feedback)
- Crear ticket: título, descripción, tipo+número de referencia, prioridad, imagen
- Las imágenes se guardan en `[dir instalación]/images/` con nombre UUID
- Dashboard con estadísticas (abierto / procesando / pausado / terminado)
- Vista "Mis Tickets" para usuarios
- Vista "Todos los Tickets" con filtros por estado y prioridad (desarrollador)
- Detalle de ticket con timeline de historial
- Cambio de estado (desarrollador) con feedback/respuesta obligatorio en ciertos estados
- Gestión de usuarios: crear, editar, desactivar (desarrollador)

## Estructura de Directorios
```
ticket Felman/
├── Status.md
├── SQL.sql
├── package.json
├── main.js
├── preload.js
├── database.js
├── assets/
│   └── icon.ico          ← reemplazar con icono real
├── images/               ← creada automáticamente en runtime
└── renderer/
    ├── index.html
    ├── css/
    │   └── main.css
    └── js/
        └── app.js
```

## Comandos
```bash
npm install          # instalar dependencias
npm start            # ejecutar en desarrollo
npm run build        # generar instalador .exe en /dist
```

## Para la IA que continúe este proyecto
- El instalador NSIS instala en `C:\TicketFelman` (configurable)
- Las imágenes en producción van a `C:\TicketFelman\images\`
- En desarrollo van a `[__dirname]/images/`
- Se usa `app.isPackaged` para distinguir entorno
- Todos los IPC channels están en `preload.js` (API expuesta al renderer)
- La lógica de vistas está en `renderer/js/app.js` con sistema de navegación por `state.page`
- Los estilos de estados: abierto=azul, procesando=naranja, pausado=gris, terminado=verde
