#!/bin/bash
# Script para iniciar backend y frontend de AjedrezTorns1.8
# Configura el entorno y maneja dependencias automáticamente
# Versión compatible con Windows (Git Bash)

# Configurar para que el script no se detenga ante errores
set -e

# Detectar si estamos en Windows
if [[ "$OSTYPE" == "msys" || "$OSTYPE" == "win32" || "$OSTYPE" == "cygwin" || "$OSTYPE" == "msys2" ]]; then
  IS_WINDOWS=true
  # Agregar Node.js al PATH si no está
  if ! command -v node &> /dev/null; then
    export PATH="$PATH:/c/Program Files/nodejs/"
  fi
else
  IS_WINDOWS=false
fi

# Colores para la salida
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

info() { echo -e "${GREEN}[INFO]${NC} $1"; return 0; }
error() { echo -e "${RED}[ERROR]${NC} $1"; return 1; }
warn() { echo -e "${YELLOW}[ADVERTENCIA]${NC} $1"; return 0; }

# Verificar carpetas necesarias
if [ ! -d "backend" ] || [ ! -d "frontend" ]; then
  error "Faltan las carpetas backend o frontend en el proyecto."
  exit 1
fi

# 1. Configurar SESSION_SECRET si no existe
if [ ! -f ".env" ]; then
  info "Creando archivo .env..."
  echo "SESSION_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'));" 2>/dev/null || echo "clave-segura-por-defecto-cambiar-en-produccion")" > .env
  export $(grep -v '^#' .env | xargs)
  info "Archivo .env creado con SESSION_SECRET"
else
  # Cargar variables de entorno existentes
  export $(grep -v '^#' .env | xargs 2>/dev/null) || true
fi

# 2. Verificar e instalar dependencias del frontend
if [ ! -d "frontend/node_modules/tailwindcss" ] || [ ! -d "frontend/node_modules/@tailwindcss/postcss" ] || [ ! -d "frontend/node_modules/aframe" ] || [ ! -f "frontend/vite.config.js" ]; then
  warn "Instalando dependencias del frontend (puede tomar un momento)..."
  if ! (cd frontend && npm install -D tailwindcss postcss autoprefixer @tailwindcss/postcss aframe@latest); then
    error "Error al instalar dependencias del frontend"
    exit 1
  fi
  
  # Configurar Vite para ignorar errores de source maps
  info "Configurando Vite para ignorar errores de A-Frame..."
  if [ "$IS_WINDOWS" = true ]; then
    # Usar comando compatible con Windows
    cat > frontend/vite.config.js << 'EOL'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      onwarn(warning, warn) {
        // Ignorar errores de source maps
        if (warning.code === 'SOURCEMAP_ERROR' || 
            warning.code === 'SOURCEMAP_BROKEN' ||
            warning.plugin === 'vite:css' ||
            (warning.message && warning.message.includes('aframe'))) {
          return
        }
        warn(warning)
      }
    }
  },
  server: {
    host: '0.0.0.0',
    port: 5000,
    allowedHosts: true,
    proxy: {
      '/auth': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false
      },
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false
      }
    }
  }
})
EOL
  else
    # Configuración para Linux/Mac
    cat > frontend/vite.config.js << 'EOL'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      onwarn(warning, warn) {
        // Ignorar errores de source maps
        if (warning.code === 'SOURCEMAP_ERROR' || 
            warning.code === 'SOURCEMAP_BROKEN' ||
            warning.plugin === 'vite:css' ||
            (warning.message && warning.message.includes('aframe'))) {
          return
        }
        warn(warning)
      }
    }
  },
  server: {
    host: '0.0.0.0',
    port: 5000,
    allowedHosts: true,
    proxy: {
      '/auth': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false
      },
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false
      }
    }
  }
})
EOL
  fi
  
  # Crear configuración de Tailwind si no existe
  if [ ! -f "frontend/tailwind.config.js" ]; then
    if ! (cd frontend && npx tailwindcss init -p); then
      error "Error al inicializar Tailwind CSS"
      exit 1
    fi
  fi
  
  # Asegurar que la configuración de PostCSS sea correcta
  if ! echo "module.exports = {
  plugins: {
    '@tailwindcss/postcss': {},
    autoprefixer: {},
  },
};" > frontend/postcss.config.js; then
    error "Error al configurar PostCSS"
    exit 1
  fi
  
  # Crear archivo CSS básico si no existe
  if [ ! -f "frontend/src/index.css" ]; then
    if ! mkdir -p frontend/src; then
      error "No se pudo crear el directorio frontend/src"
      exit 1
    fi
    if ! echo -e "@tailwind base;\n@tailwind components;\n@tailwind utilities;" > frontend/src/index.css; then
      error "Error al crear el archivo CSS"
      exit 1
    fi
  fi
  
  info "Dependencias del frontend instaladas correctamente"
fi

# 3. Iniciar backend en segundo plano en el puerto 3001
info "Iniciando backend en puerto 3001..."
if [ "$IS_WINDOWS" = true ]; then
  # Usar start /B para ejecutar en segundo plano sin nueva ventana
  (cd backend && set PORT=3001 && start "" /B cmd /c "npm start" > backend.log 2>&1) &
  BACKEND_PID=$!
else
  (cd backend && PORT=3001 npm start > ../backend.log 2>&1) &
  BACKEND_PID=$!
fi

# Pequeña pausa para dar tiempo al backend
sleep 2

# 4. Iniciar frontend en segundo plano en el puerto 5000
info "Iniciando frontend en puerto 5000..."
if [ "$IS_WINDOWS" = true ]; then
  # Usar start /B para ejecutar en segundo plano sin nueva ventana
  (cd frontend && set PORT=5000 && start "" /B cmd /c "npm start" > frontend.log 2>&1) &
  FRONTEND_PID=$!
else
  (cd frontend && PORT=5000 npm start > ../frontend.log 2>&1) &
  FRONTEND_PID=$!
fi

# Mostrar URL del frontend
sleep 5  # Dar más tiempo para que los servidores inicien
FRONTEND_URL="http://localhost:5000"
BACKEND_URL="http://localhost:3001"
info "========================================"
info "¡Servidores iniciados correctamente!"
info "Frontend: ${FRONTEND_URL}"
info "Backend API: ${BACKEND_URL}"
info "========================================"
info "Presiona Ctrl+C para detener los servidores"
info "Logs del backend: tail -f backend.log"
info "Logs del frontend: tail -f frontend.log"
info "========================================"

# Intentar abrir el navegador
if [ "$IS_WINDOWS" = true ]; then
  # Comando para Windows
  start "" "$FRONTEND_URL" >/dev/null 2>&1 || info "No se pudo abrir el navegador automáticamente"
elif command -v xdg-open >/dev/null 2>&1; then
  # Comando para Linux
  xdg-open "$FRONTEND_URL" >/dev/null 2>&1 || true
elif command -v open >/dev/null 2>&1; then
  # Comando para MacOS
  open "$FRONTEND_URL" >/dev/null 2>&1 || true
else
  info "Por favor abre manualmente: $FRONTEND_URL"
fi

# Función para limpiar al salir
cleanup() {
  echo
  info "Deteniendo servidores..."
  if [ "$IS_WINDOWS" = true ]; then
    # En Windows, necesitamos usar taskkill
    taskkill /F /PID $BACKEND_PID >nul 2>&1
    taskkill /F /PID $FRONTEND_PID >nul 2>&1
  else
    kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
  fi
  info "Servidores detenidos. Hasta luego!"
  exit 0
}

# Configurar trap para Ctrl+C
trap cleanup INT TERM

echo
info "Presiona Ctrl+C para detener los servidores"
info "Logs del backend y frontend aparecerán a continuación"
echo "---------------------------------------------------"
echo

# Mantener el script corriendo
wait $BACKEND_PID $FRONTEND_PID 2>/dev/null || true
