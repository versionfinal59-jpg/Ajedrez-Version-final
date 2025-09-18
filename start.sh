#!/bin/bash
# Script para iniciar AjedrezTorns1.8 en Windows con Git Bash

# Configurar para que el script no se detenga ante errores
set -e

# Función para liberar puertos en Windows
kill_process_on_port() {
  local port=$1
  if [[ "$IS_WINDOWS" == "true" ]]; then
    # Para Windows
    local pid=$(netstat -ano | findstr ":$port" | findstr LISTENING | awk '{print $5}')
    if [ ! -z "$pid" ]; then
      echo "Deteniendo proceso en puerto $port (PID: $pid)"
      taskkill /F /PID $pid > /dev/null 2>&1 || true
    fi
  else
    # Para Linux/Mac
    local pid=$(lsof -ti :$port)
    if [ ! -z "$pid" ]; then
      echo "Deteniendo proceso en puerto $port (PID: $pid)"
      kill -9 $pid > /dev/null 2>&1 || true
    fi
  fi
}

# Función para verificar si un puerto está en uso
is_port_in_use() {
  local port=$1
  if [[ "$IS_WINDOWS" == "true" ]]; then
    netstat -ano | findstr ":$port" | findstr LISTENING > /dev/null
    return $?
  else
    lsof -i :$port > /dev/null 2>&1
    return $?
  fi
}

# Colores para la salida
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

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

info() { echo -e "${GREEN}[INFO]${NC} $1"; }
error() { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }
warn() { echo -e "${YELLOW}[ADVERTENCIA]${NC} $1"; }

# Verificar que existan las carpetas necesarias
if [ ! -d "backend" ] || [ ! -d "frontend" ]; then
  error "Faltan las carpetas 'backend' o 'frontend' en el proyecto."
fi

# Verificar que Node.js esté instalado
if ! command -v node &> /dev/null; then
  error "Node.js no está instalado o no está en el PATH. Por favor instálalo primero."
fi

# Verificar e instalar dependencias del frontend
if [ ! -d "frontend/node_modules" ]; then
  info "Instalando dependencias del frontend..."
  (cd frontend && npm install) || error "Error al instalar dependencias del frontend"
fi

# Verificar e instalar dependencias del backend
if [ ! -d "backend/node_modules" ]; then
  info "Instalando dependencias del backend..."
  (cd backend && npm install) || error "Error al instalar dependencias del backend"
fi

# Liberar puertos antes de iniciar
info "Liberando puertos 3001 y 5000..."
kill_process_on_port 3001
kill_process_on_port 5000

# Esperar un momento para asegurar que los puertos se liberen
sleep 2

# Configurar SESSION_SECRET si no existe
if [ -z "$SESSION_SECRET" ]; then
  # Generar una clave secreta segura
  if command -v node &> /dev/null; then
    export SESSION_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'));" 2>/dev/null)
  fi
  
  # Si no se pudo generar con node, usar una clave por defecto (solo para desarrollo)
  if [ -z "$SESSION_SECRET" ]; then
    export SESSION_SECRET="clave-segura-por-defecto-cambiar-en-produccion-1234567890"
    warn "Usando SESSION_SECRET por defecto. No es seguro para producción."
  fi
  
  info "SESSION_SECRET configurada: ${SESSION_SECRET:0:10}..."
fi

# Matar procesos que puedan estar usando los puertos
info "Deteniendo procesos en los puertos 3001 y 5000..."
if [ "$IS_WINDOWS" = true ]; then
  # Comandos para Windows
  taskkill /F /IM node.exe 2>/dev/null || true
  netstat -ano | findstr :3001 | findstr LISTENING | awk '{print $5}' | xargs -I{} taskkill /F /PID {} 2>/dev/null || true
  netstat -ano | findstr :5000 | findstr LISTENING | awk '{print $5}' | xargs -I{} taskkill /F /PID {} 2>/dev/null || true
else
  # Comandos para Linux/Mac
  pkill -f "node.*3001" 2>/dev/null || true
  pkill -f "node.*5000" 2>/dev/null || true
  fuser -k -n tcp 3001 2>/dev/null || true
  fuser -k -n tcp 5000 2>/dev/null || true
fi

# Iniciar backend en segundo plano
info "Iniciando backend en http://localhost:3001"

# Crear archivo .env temporal para el backend
cat > backend/.env << EOL
PORT=3001
JWT_SECRET=${JWT_SECRET}
SESSION_SECRET=${SESSION_SECRET}
EOL

# Instalar dependencias del backend si no existen
if [ ! -d "backend/node_modules" ]; then
  info "Instalando dependencias del backend..."
  (cd backend && npm install) || error "Error al instalar dependencias del backend"
fi

# Función para iniciar el backend
start_backend() {
  while true; do
    # Verificar si el puerto está en uso
    if is_port_in_use 3001; then
      warn "El puerto 3001 está en uso. Intentando liberar..."
      kill_process_on_port 3001
      sleep 2
      
      # Verificar de nuevo
      if is_port_in_use 3001; then
        error "No se pudo liberar el puerto 3001. Por favor, cierra manualmente el proceso que lo está usando."
      fi
    fi
    
    info "Iniciando backend..."
    (cd backend && npm start 2>&1 | tee -a backend.log)
    
    # Si llegamos aquí, el backend se detuvo inesperadamente
    error "El backend se detuvo inesperadamente. Reiniciando en 3 segundos..."
    sleep 3
  done
}

# Iniciar backend en segundo plano
start_backend &

# Esperar a que el backend se inicie
sleep 5

# Esperar a que el backend esté listo
info "Esperando a que el backend esté listo..."
for i in {1..10}; do
  if curl -s http://localhost:3001 >/dev/null; then
    info "¡Backend listo!"
    break
  fi
  sleep 1
  echo -n "."
done

# Instalar dependencias del frontend
info "Instalando dependencias del frontend..."
(cd frontend && npm install) || error "Error al instalar dependencias del frontend"

# Construir el frontend
info "Construyendo el frontend..."
(cd frontend && npm run build) || error "Error al construir el frontend"

# Iniciar frontend en segundo plano
info "Iniciando frontend en http://localhost:5000"

# Crear archivo .env temporal para el frontend
cat > frontend/.env << EOL
VITE_API_URL=http://localhost:3001
PORT=5000
EOL

# Función para reiniciar el frontend
start_frontend() {
  while true; do
    # Verificar si el puerto está en uso
    if is_port_in_use 5000; then
      warn "El puerto 5000 está en uso. Intentando liberar..."
      kill_process_on_port 5000
      sleep 2
      
      # Verificar de nuevo
      if is_port_in_use 5000; then
        error "No se pudo liberar el puerto 5000. Por favor, cierra manualmente el proceso que lo está usando."
      fi
    fi
    
    info "Iniciando frontend..."
    (cd frontend && npm start 2>&1 | tee -a frontend.log)
    
    # Si llegamos aquí, el frontend se detuvo inesperadamente
    error "El frontend se detuvo inesperadamente. Reiniciando en 3 segundos..."
    sleep 3
  done
}

# Iniciar frontend en segundo plano
start_frontend &

# Esperar a que el frontend se inicie
sleep 5

# Abrir el navegador
info "Abriendo el navegador..."
start "" "http://localhost:5000" 2>/dev/null || 
xdg-open "http://localhost:5000" 2>/dev/null || 
open "http://localhost:5000" 2>/dev/null || 
warn "No se pudo abrir el navegador automáticamente. Por favor abre http://localhost:5000 manualmente."

# Mostrar mensaje de ayuda
echo -e "\n${GREEN}========================================${NC}"
echo -e "${GREEN}¡Servidores iniciados correctamente!${NC}"
echo -e "${YELLOW}Frontend: http://localhost:5000${NC}"
echo -e "${YELLOW}Backend API: http://localhost:3001${NC}"
echo -e "\n${GREEN}Para detener los servidores, presiona Ctrl+C${NC}"
echo -e "${GREEN}========================================${NC}"

# Función para manejar la señal de interrupción (Ctrl+C)
handle_interrupt() {
  echo -e "\n\n¿Estás seguro de que quieres detener los servidores? [s/N] "
  read -r -n 1
  if [[ $REPLY =~ ^[SsYy]$ ]]; then
    echo -e "\nDeteniendo servidores..."
    # Matar todos los procesos hijos
    pkill -P $$
    exit 0
  else
    echo -e "\nContinuando la ejecución..."
  fi
}

# Configurar el manejador de señales
trap handle_interrupt SIGINT

# Mensaje informativo
echo ""
echo "=================================================="
echo "  Los servidores están en ejecución"
echo "  - Frontend: http://localhost:5000"
echo "  - Backend:  http://localhost:3001"
echo ""
echo "  Presiona Ctrl+C para intentar detener los servidores"
echo "=================================================="
echo ""

# Mantener el script en ejecución
while true; do sleep 1; done
