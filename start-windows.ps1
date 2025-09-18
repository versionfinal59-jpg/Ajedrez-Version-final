# Script para Windows - Iniciar AjedrezTorns 1.8
# Este script inicia todos los componentes del sistema: backend, frontend y módulos de IA

# Configuración
$ErrorActionPreference = "Stop"
$backendPort = 3001
$frontendPort = 3000
$maxRetries = 5
$retryDelay = 2

# Variables globales
$global:processes = @{}

# Funciones de utilidad
function Write-Info {
    Write-Host "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] [INFO] $($args[0])" -ForegroundColor Green
}

function Write-Warn {
    Write-Host "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] [WARN] $($args[0])" -ForegroundColor Yellow
}

function Write-Error {
    Write-Host "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] [ERROR] $($args[0])" -ForegroundColor Red
    Cleanup
    exit 1
}

function Cleanup {
    Write-Info "Deteniendo procesos..."
    foreach ($process in $global:processes.Values) {
        if (-not $process.HasExited) {
            Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
        }
    }
}

function Test-CommandExists($command) {
    try { 
        $null = Get-Command $command -ErrorAction Stop
        return $true 
    } catch { 
        return $false 
    }
}

function Wait-ForPort($port, $maxRetries, $retryDelay) {
    $retryCount = 0
    $portAvailable = $false

    while ($retryCount -lt $maxRetries) {
        try {
            $tcpClient = New-Object System.Net.Sockets.TcpClient
            $asyncResult = $tcpClient.BeginConnect('localhost', $port, $null, $null)
            $wait = $asyncResult.AsyncWaitHandle.WaitOne(1000, $false)
            
            if ($wait) {
                $tcpClient.EndConnect($asyncResult) | Out-Null
                $tcpClient.Close()
                $portAvailable = $true
                break
            }
        } catch {
            # Port is not available
        } finally {
            if ($tcpClient) { $tcpClient.Dispose() }
        }
        
        $retryCount++
        if ($retryCount -lt $maxRetries) {
            Write-Warn "Reintentando en $retryDelay segundos... (Intento $retryCount/$maxRetries)"
            Start-Sleep -Seconds $retryDelay
        }
    }
    
    return $portAvailable
}

function Start-ServiceProcess($name, $workingDir, $command, $arguments) {
    Write-Info "Iniciando $name..."
    
    try {
        $startInfo = New-Object System.Diagnostics.ProcessStartInfo
        $startInfo.FileName = $command
        $startInfo.Arguments = $arguments
        $startInfo.WorkingDirectory = $workingDir
        $startInfo.UseShellExecute = $false
        $startInfo.RedirectStandardOutput = $true
        $startInfo.RedirectStandardError = $true
        $startInfo.CreateNoWindow = $true
        
        $process = New-Object System.Diagnostics.Process
        $process.StartInfo = $startInfo
        $process.EnableRaisingEvents = $true
        
        # Redirigir salida a archivos
        $logFile = "$workingDir\$name.log"
        $errorFile = "$workingDir\$name-error.log"
        
        $process.Start() | Out-Null
        $global:processes[$name] = $process
        
        # Iniciar lectores de salida asíncronos
        $outputReader = $process.StandardOutput
        $errorReader = $process.StandardError
        
        $outputReader.ReadToEnd() | Out-File -FilePath $logFile -Append -Encoding utf8
        $errorReader.ReadToEnd() | Out-File -FilePath $errorFile -Append -Encoding utf8
        
        Start-Sleep -Seconds 1
        
        if ($process.HasExited -and $process.ExitCode -ne 0) {
            Write-Error "Error al iniciar $name. Ver $errorFile para más detalles."
            return $null
        }
        
        Write-Info "$name iniciado con PID $($process.Id)"
        return $process
    } catch {
        Write-Error "Error al iniciar $name`: $_"
        return $null
    }
}

# =====================
# 1. Verificación de requisitos
# =====================
Write-Info "Verificando requisitos del sistema..."

# Verificar Node.js y npm
if (-not (Test-CommandExists "node") -or -not (Test-CommandExists "npm")) {
    Write-Error "Node.js y npm son requeridos. Por favor instálalos desde https://nodejs.org/"
}

# Verificar versiones mínimas
$nodeVersion = (node -v).TrimStart('v')
$npmVersion = npm -v

if ([version]$nodeVersion -lt [version]"16.0.0") {
    Write-Warn "Se recomienda Node.js 16 o superior (versión actual: $nodeVersion)"
}

if ([version]$npmVersion -lt [version]"7.0.0") {
    Write-Warn "Se recomienda npm 7 o superior (versión actual: $npmVersion)"
}

# Verificar conexión a internet
try {
    $null = Test-NetConnection -ComputerName "supabase.com" -Port 443 -ErrorAction Stop
} catch {
    Write-Warn "No se pudo verificar la conexión a internet. Algunas funciones pueden no estar disponibles."
}

# =====================
# 2. Instalación de dependencias
# =====================
Write-Info "Instalando dependencias..."

# Instalar dependencias del backend
if (Test-Path "backend" -PathType Container) {
    Write-Info "Instalando dependencias del backend..."
    try {
        Set-Location backend
        npm install --no-audit --no-fund
        Set-Location ..
    } catch {
        Write-Error "Error al instalar dependencias del backend: $_"
    }
} else {
    Write-Error "No se encontró el directorio 'backend'"
}

# Instalar dependencias del frontend
if (Test-Path "frontend" -PathType Container) {
    Write-Info "Instalando dependencias del frontend..."
    try {
        Set-Location frontend
        npm install --no-audit --no-fund
        Set-Location ..
    } catch {
        Write-Error "Error al instalar dependencias del frontend: $_"
    }
} else {
    Write-Error "No se encontró el directorio 'frontend'"
}

# =====================
# 3. Configuración de variables de entorno
# =====================
Write-Info "Verificando configuración..."

# Verificar archivo .env del backend
if (-not (Test-Path "backend\.env")) {
    Write-Warn "No se encontró backend\.env. Creando archivo de ejemplo..."
    
    @"
# Configuración de la aplicación
NODE_ENV=development
PORT=$backendPort

# Configuración de Supabase
SUPABASE_URL=your_supabase_url_here
SUPABASE_KEY=your_supabase_key_here
SUPABASE_JWT_SECRET=your_jwt_secret_here

# Configuración de la base de datos
DATABASE_URL=your_database_url_here

# Configuración de autenticación
JWT_SECRET=your_jwt_secret_here
JWT_EXPIRES_IN=7d

# Otras configuraciones
LOG_LEVEL=debug
"@ | Out-File -FilePath "backend\.env" -Encoding utf8
    
    Write-Warn "Por favor, configura el archivo backend\.env con tus credenciales"
    Copy-Item "backend\.env" "backend\.env.example" -Force
}

# Cargar variables de entorno
Get-Content "backend\.env" | ForEach-Object {
    $name, $value = $_.Split('=', 2)
    if ($name -and $value) {
        [System.Environment]::SetEnvironmentVariable($name, $value, 'Process')
    }
}

# =====================
# 4. Verificación de servicios externos
# =====================
Write-Info "Verificando servicios externos..."

# Verificar conexión a Supabase
$supabaseUrl = [System.Environment]::GetEnvironmentVariable('SUPABASE_URL')
$supabaseKey = [System.Environment]::GetEnvironmentVariable('SUPABASE_KEY')

if ($supabaseUrl -and $supabaseKey) {
    Write-Info "Verificando conexión a Supabase..."
    try {
        $headers = @{
            "apikey" = $supabaseKey
        }
        $response = Invoke-WebRequest -Uri "$supabaseUrl/rest/v1/" -Headers $headers -Method Head -UseBasicParsing -ErrorAction Stop
        Write-Info "Conexión a Supabase exitosa."
    } catch {
        Write-Warn "No se pudo conectar a Supabase. Algunas funciones pueden no estar disponibles."
    }
} else {
    Write-Warn "No se configuraron las credenciales de Supabase. Algunas funciones pueden no estar disponibles."
}

# =====================
# 5. Inicio de servicios
# =====================

# Configurar manejo de Ctrl+C
[Console]::TreatControlCAsInput = $false
[Console]::CursorVisible = $false

# Registrar manejador de eventos para Ctrl+C
[Console]::CancelKeyPress.Add({
    param($sender, $args)
    $args.Cancel = $true
    Write-Host ""
    Cleanup
    exit 0
})

try {
    # Iniciar backend
    $backendProcess = Start-ServiceProcess -name "Backend" -workingDir "$PWD\backend" -command "node" -arguments "server.js"
    if (-not $backendProcess) { throw "No se pudo iniciar el backend" }

    # Esperar a que el backend esté disponible
    Write-Info "Esperando a que el backend esté disponible..."
    if (-not (Wait-ForPort -port $backendPort -maxRetries $maxRetries -retryDelay $retryDelay)) {
        throw "El backend no está respondiendo en el puerto $backendPort"
    }

    # Iniciar frontend
    $frontendProcess = Start-ServiceProcess -name "Frontend" -workingDir "$PWD\frontend" -command "npm" -arguments "start"
    if (-not $frontendProcess) { throw "No se pudo iniciar el frontend" }

    # Iniciar módulos de IA
    $iaModules = @("aperturus", "tactix", "stylo", "stocky", "creativo", "humanoide")
    foreach ($ia in $iaModules) {
        $iaScript = "$PWD\ai\$ia.js"
        if (Test-Path $iaScript -PathType Leaf) {
            $iaProcess = Start-ServiceProcess -name "IA $ia" -workingDir "$PWD\ai" -command "node" -arguments "$ia.js"
            if (-not $iaProcess) {
                Write-Warn "No se pudo iniciar el módulo de IA: $ia"
            }
        } else {
            Write-Warn "Módulo de IA no encontrado: $iaScript"
        }
    }

    # =====================
    # 6. Verificación de estado
    # =====================
    Write-Info "Verificando estado de los servicios..."

    # Verificar backend
    try {
        $healthResponse = Invoke-WebRequest -Uri "http://localhost:$backendPort/health" -UseBasicParsing -ErrorAction Stop
        if ($healthResponse.StatusCode -eq 200) {
            Write-Info "Backend funcionando correctamente en http://localhost:$backendPort"
        } else {
            Write-Warn "El backend no responde correctamente en http://localhost:$backendPort"
        }
    } catch {
        Write-Warn "No se pudo verificar el estado del backend: $_"
    }

    # Verificar frontend
    try {
        $frontendResponse = Invoke-WebRequest -Uri "http://localhost:$frontendPort" -UseBasicParsing -ErrorAction Stop
        if ($frontendResponse.StatusCode -eq 200) {
            Write-Info "Frontend funcionando correctamente en http://localhost:$frontendPort"
        } else {
            Write-Warn "El frontend no responde correctamente en http://localhost:$frontendPort"
        }
    } catch {
        Write-Warn "No se pudo verificar el estado del frontend: $_"
    }

    # =====================
    # 7. Interfaz de usuario
    # =====================
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "  AjedrezTorns 1.8 - Inicio completado" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Cyan
    
    Write-Host "`nServicios en ejecución:" -ForegroundColor Blue
    foreach ($processName in $global:processes.Keys) {
        $process = $global:processes[$processName]
        if ($process -and -not $process.HasExited) {
            Write-Host "  ✓ $processName (PID: $($process.Id))" -ForegroundColor Green
        } else {
            Write-Host "  ✗ $processName (No está en ejecución)" -ForegroundColor Red
        }
    }

    Write-Host "`nAccesos rápidos:" -ForegroundColor Blue
    Write-Host "  - Frontend:    http://localhost:$frontendPort" -ForegroundColor Yellow
    Write-Host "  - Backend:     http://localhost:$backendPort" -ForegroundColor Yellow
    Write-Host "  - Documentación API:  http://localhost:$backendPort/api-docs" -ForegroundColor Yellow
    
    Write-Host "`nPresiona Ctrl+C para detener todos los servicios" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host ""

    # Mantener el script en ejecución
    while ($true) {
        # Verificar si algún proceso ha fallado
        foreach ($processName in $global:processes.Keys) {
            $process = $global:processes[$processName]
            if ($process -and $process.HasExited -and $process.ExitCode -ne 0) {
                Write-Error "El proceso $processName ha fallado con código de salida $($process.ExitCode)"
            }
        }
        
        Start-Sleep -Seconds 10
    }
} catch {
    Write-Error $_
} finally {
    Cleanup
}
