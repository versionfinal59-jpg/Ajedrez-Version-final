<div align="center">
  <h1>♟️ AjedrezTorns 1.8</h1>
  <p>Plataforma de ajedrez online avanzada con múltiples modos de juego, IAs, realidad aumentada y arquitectura escalable.</p>
  
  [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
  [![Node.js](https://img.shields.io/badge/Node.js-18.x+-green.svg)](https://nodejs.org/)
  [![React](https://img.shields.io/badge/React-18.x-blue.svg)](https://reactjs.org/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178c6.svg)](https://www.typescriptlang.org/)
  [![Supabase](https://img.shields.io/badge/Supabase-3.x-3ecf8e.svg)](https://supabase.com/)
  
  ![AjedrezTorns Demo](https://via.placeholder.com/800x400.png?text=AjedrezTorns+Demo)
</div>

## 🚀 Características Principales

### 🎮 Modos de Juego
- **Clásico** - Ajedrez estándar con reloj
- **Relámpago** - Partidas rápidas con tiempo limitado
- **A ciegas** - Entrena tu memoria visual
- **Torneos** - Compite en torneos con múltiples jugadores
- **Entrenamiento** - Mejora con ejercicios tácticos
- **Puzzle del día** - Desafíos diarios
- **Personalizado** - Crea partidas con reglas personalizadas
- **Contra IA** - Diferentes niveles de dificultad
- **AR** - Juega en Realidad Aumentada

### 🤖 Motores de IA Integrados
- **Aperturus** - Experto en aperturas
- **Tactix** - Especialista en táctica
- **Stylo** - Analiza tu estilo de juego
- **Stocky** - Motor de ajedrez clásico
- **Creativo** - Movimientos inesperados
- **Humanoide** - Juega como un humano

### 🌐 Tecnologías Principales
- **Frontend**: React 18, TypeScript, Tailwind CSS, Three.js, AR.js
- **Backend**: Node.js, Express, Socket.io, JWT
- **Base de datos**: PostgreSQL (Supabase)
- **IA**: Stockfish, TensorFlow.js, OpenAI API
- **Despliegue**: Docker, GitHub Actions, Vercel/Netlify

## 🛠️ Instalación

### Requisitos Previos
- Node.js 18.x o superior
- npm 9.x o superior
- PostgreSQL 14+ (o cuenta en Supabase)
- Git

### Pasos de Instalación

1. **Clonar el repositorio**
   ```bash
   git clone https://github.com/tuusuario/ajedrez-torns.git
   cd ajedrez-torns
   ```

2. **Configurar variables de entorno**
   ```bash
   cp .env.example .env
   # Editar el archivo .env con tus credenciales
   ```

3. **Instalar dependencias**
   ```bash
   # Instalar dependencias del root
   npm install
   
   # Instalar dependencias del backend
   cd backend
   npm install
   
   # Instalar dependencias del frontend
   cd ../frontend
   npm install
   
   # Volver al directorio raíz
   cd ..
   ```

4. **Iniciar la aplicación**
   ```bash
   # Modo desarrollo
   npm run dev
   
   # O para producción
   npm run build
   npm start
   ```

5. **Abrir en el navegador**
   ```
   http://localhost:3000
   ```

## 🏗️ Estructura del Proyecto

```
AjedrezTorns1.8/
├── .github/              # Configuración de GitHub Actions
├── ai/                   # Módulos de IA personalizados
│   ├── aperturus.js      # Tutor de aperturas
│   ├── tactix.js         # Entrenador táctico
│   ├── stylo.js          # Analista de estilo
│   ├── stocky.js         # Motor de juego clásico
│   ├── creativo.js       # Movimientos creativos
│   └── humanoide.js      # Juega como humano
├── backend/              # Servidor Node.js
│   ├── config/           # Configuraciones
│   ├── controllers/      # Controladores
│   ├── middleware/       # Middleware de Express
│   ├── models/           # Modelos de base de datos
│   ├── routes/           # Rutas de la API
│   ├── services/         # Lógica de negocio
│   ├── utils/            # Utilidades
│   ├── server.js         # Punto de entrada
│   └── package.json      # Dependencias del backend
├── frontend/             # Aplicación React
│   ├── public/           # Archivos estáticos
│   └── src/
│       ├── assets/       # Recursos estáticos
│       ├── components/   # Componentes reutilizables
│       ├── config/       # Configuración
│       ├── contexts/     # Contextos de React
│       ├── hooks/        # Custom Hooks
│       ├── layouts/      # Diseños de página
│       ├── pages/        # Componentes de página
│       ├── services/     # Servicios API
│       ├── store/        # Gestión de estado
│       ├── styles/       # Estilos globales
│       ├── types/        # Tipos de TypeScript
│       ├── utils/        # Utilidades
│       ├── App.tsx       # Componente raíz
│       └── main.tsx      # Punto de entrada
├── scripts/             # Scripts de utilidad
├── .env.example         # Plantilla de variables de entorno
├── package.json         # Dependencias del root
├── start.all            # Script de inicio universal
└── README.md            # Este archivo
```

## 🧠 Arquitectura

### Backend
- **API RESTful** con Express.js
- **WebSockets** para partidas en tiempo real
- **Autenticación** con JWT y OAuth 2.0
- **Base de datos** PostgreSQL con Supabase
- **Cache** con Redis (opcional)
- **Colas de tareas** con Bull (para tareas asíncronas)

### Frontend
- **Single Page Application** con React 18
- **Gestión de estado** con React Query y Zustand
- **Estilos** con Tailwind CSS y CSS Modules
- **Gráficos 3D** con Three.js
- **Realidad Aumentada** con AR.js
- **Enrutamiento** con React Router v6

### IA
- **Stockfish** para análisis de movimientos
- **TensorFlow.js** para modelos de IA personalizados
- **OpenAI API** para análisis de partidas
- **Módulos personalizables** para diferentes estilos de juego

## 🚀 Despliegue

### Despliegue en Vercel (Frontend)
```bash
# Instalar Vercel CLI
npm install -g vercel

# Iniciar sesión
vercel login

# Desplegar
cd frontend
vercel --prod
```

### Despliegue en Railway (Backend)
```bash
# Instalar Railway CLI
npm i -g @railway/cli

# Iniciar sesión
railway login

# Desplegar
railway up
```

### Docker Compose (Desarrollo local)
```bash
docker-compose up -d
```

## 🤝 Contribuir

¡Las contribuciones son bienvenidas! Por favor, lee nuestras [pautas de contribución](CONTRIBUTING.md) antes de enviar un pull request.

1. Haz un fork del proyecto
2. Crea una rama para tu característica (`git checkout -b feature/AmazingFeature`)
3. Haz commit de tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Haz push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para más detalles.

## ✨ Agradecimientos

- [chess.js](https://github.com/jhlywa/chess.js) - Biblioteca de ajedrez para JavaScript
- [Stockfish](https://stockfishchess.org/) - Motor de ajedrez de código abierto
- [Supabase](https://supabase.com/) - Backend como servicio
- [React Chessboard](https://github.com/Clariity/react-chessboard) - Tablero de ajedrez interactivo para React
- Para agregar funcionalidades, sigue los ejemplos y la estructura modular.

---

¿Dudas? Consulta los comentarios en los archivos o abre un issue.

El servidor se ejecutará en `http://localhost:5000`

### Configuración del Frontend

1. Abre una nueva terminal y navega a la carpeta del frontend:
```bash
cd frontend
```

2. Instala las dependencias:
```bash
npm install
```

3. Inicia la aplicación React:
```bash
npm start
```

La aplicación se abrirá en `http://localhost:3000`

## Uso

### Inicio de Sesión
1. Ingresa un nombre de usuario único
2. Haz clic en "Iniciar Sesión"

### Juego Online
1. Selecciona "Juego Online" desde el menú principal
2. Se creará automáticamente una sala de juego
3. Comparte el código de sala con otro jugador
4. ¡Comienza a jugar cuando se una tu oponente!

### Juego contra IA
1. Selecciona "Contra IA" desde el menú principal
2. Juega inmediatamente contra la computadora
3. La IA hace movimientos aleeatórios válidos

### Torneos
1. Ve a la sección "Torneos"
2. Crea un nuevo torneo o únete a uno existente
3. El creador puede generar emparejamientos manuales
4. Registra los resultados de cada partida

### Lista de Usuarios
1. Ve a "Usuarios" para ver quién está conectado
2. Invita a otros jugadores a partidas
3. Ve perfiles y ratings

## Tecnologías Utilizadas

### Backend
- **Express.js**: Framework web para Node.js
- **Socket.io**: Comunicación en tiempo real
- **CORS**: Manejo de políticas de origen cruzado

### Frontend
- **React 18**: Biblioteca de interfaz de usuario
- **Tailwind CSS**: Framework de CSS utilitario
- **chess.js**: Validación de movimientos de ajedrez
- **Socket.io-client**: Cliente para comunicación en tiempo real
- **React Router**: Navegación (preparado para futuras rutas)

## Funcionalidades Implementadas

✅ **Sistema de Usuarios**
- Registro simple con nombre de usuario
- Lista de usuarios conectados
- 🔐 Autenticación con contraseñas
- 📊 Sistema de rating ELO
- 💾 Persistencia de datos con base de datos
- 🎯 Motor de IA más avanzado (Stockfish)
- 📱 Aplicación móvil
- 🎨 Temas personalizables del tablero
- 📈 Estadísticas de jugador
- 💬 Chat en tiempo real

## Contribución

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## Licencia

Este proyecto está bajo la Licencia MIT. Ve el archivo `LICENSE` para más detalles.

## Soporte

Si encuentras algún problema o tienes sugerencias, por favor abre un issue en el repositorio del proyecto.

---

¡Disfruta jugando ajedrez online! ♟️
"# AjedrezOnlinePrix."  
"# AjedrezTorns1.2" 
"# AjedrezTorns1.4" 
"# AjedrezTorns1.8" 
"# Ajedrez" 
"# Ajedrezplus" 
"# Ajedrez-Version-final" 
