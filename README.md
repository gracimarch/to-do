# To Do · Diario de Estudio

Aplicación web de organización personal, tareas, calendario, notas rápidas y temporizador Pomodoro, construida con **React** y **Firebase**, con una interfaz minimalista de estética editorial.

## Características principales

- **Gestión de tareas**: creación, edición, eliminación, prioridades (`Baja`, `Media`, `Alta`), fechas de vencimiento, filtros (`Todas`, `Pendientes`, `Completadas`) y vistas (`Hoy`, `Mañana`, `Esta semana`, `Todas`, `Completadas`, `Pendientes`).
- **Dos estilos de diseño**: alterná en vivo entre **Bento Grid** (predeterminado) y **Sidebar clásico**.
- **Tema y paletas editoriales**: modo **Claro** u **Oscuro** independiente combinado con 7 paletas de color (`Pizarra`, `Bosque`, `Pergamino`, `Rosa`, `Ciruela`, `Terracota`, `Salvia`) y fondo ambiental sutil adaptable.
- **Calendario mensual**: grilla configurable (inicio en domingo o lunes), vista por día y agenda de próximas tareas.
- **Notas rápidas**: editor de texto enriquecido con autoguardado en tiempo real, colores pastel y notas fijadas en el inicio.
- **Temporizador Pomodoro**: ciclos configurables de enfoque y descanso, persistencia local, sonido de aviso y sincronización precisa aunque cambies de pestaña o de vista.
- **Autenticación y cuenta**: inicio de sesión y registro con **Google** o **correo y contraseña** (con verificación de correo obligatoria), vinculación/desvinculación de Google, restablecimiento de contraseña y eliminación de cuenta.
- **Multi-idioma**: soporte completo en **Español** e **English** desde Configuración.
- **Atajos de teclado**: `Ctrl/Cmd + N` para nueva tarea y `Esc` para cerrar modales.

## Tecnologías

- [React 19](https://react.dev/) + [Vite 6](https://vite.dev/)
- [Firebase](https://firebase.google.com/) (Authentication + Cloud Firestore)
- [@animateicons/react](https://animateicons.in/) (íconos animados estilo Lucide)
- [pnpm](https://pnpm.io/)

## Requisitos previos

- **Node.js** `>= 18.17`
- **pnpm**

## Instalación y uso local

1. Clonar el repositorio e instalar dependencias:

```bash
pnpm install
```

2. Configurar las variables de entorno copiando `.env.example` a `.env` y completando tus credenciales de Firebase:

```bash
cp .env.example .env
```

Variables requeridas en `.env`:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_MEASUREMENT_ID=
```

3. Iniciar el servidor de desarrollo:

```bash
pnpm dev
```

4. Generar build de producción:

```bash
pnpm run build
```

## Estructura del proyecto

```text
src/
├── components/   # Vistas, modales, barra lateral, cabecera bento y tarjetas
├── constants/    # Paletas, traducciones (es/en) y constantes
├── contexts/     # AuthContext, I18nContext y ToastContext
├── firebase/     # Inicialización de Firebase con variables de entorno
├── hooks/        # useTasks, useNotes y usePomodoro
├── styles/       # tokens.css, global.css y auth.css
└── utils/        # Utilidades de fechas y formato local
```
