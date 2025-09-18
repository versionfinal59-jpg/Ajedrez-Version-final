import winston from 'winston';
import path from 'path';
import { fileURLToPath } from 'url';
import config from '../config/config.js';

const { combine, timestamp, printf, colorize, json } = winston.format;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Formato personalizado para la consola
const consoleFormat = printf(({ level, message, timestamp, stack }) => {
  const log = `${timestamp} ${level}: ${message}`;
  return stack ? `${log}\n${stack}` : log;
});

// Configuración de niveles de log
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

// Colores para los niveles de log
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'blue',
};

// Aplicar colores
winston.addColors(colors);

// Filtro para logs de error
const errorFilter = winston.format((info) => {
  return info.level === 'error' ? info : false;
});

// Filtro para logs de info y warn
const infoFilter = winston.format((info) => {
  return info.level === 'info' || info.level === 'warn' ? info : false;
});

// Configuración de transportes
const transports = [];

// Solo agregar transporte de consola si no estamos en producción
if (process.env.NODE_ENV !== 'production') {
  transports.push(
    new winston.transports.Console({
      format: combine(
        colorize({ all: true }),
        timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        consoleFormat
      ),
      level: 'debug',
    })
  );
}

// Agregar transporte de archivos para producción
if (process.env.NODE_ENV === 'production') {
  // Crear directorio de logs si no existe
  const logDir = path.join(__dirname, '../../logs');
  
  // Error logs
  transports.push(
    new winston.transports.File({
      filename: path.join(logDir, 'error.log'),
      level: 'error',
      format: combine(errorFilter(), timestamp(), json()),
    })
  );
  
  // Info y warn logs
  transports.push(
    new winston.transports.File({
      filename: path.join(logDir, 'combined.log'),
      level: 'info',
      format: combine(infoFilter(), timestamp(), json()),
    })
  );
  
  // Debug logs (solo en desarrollo)
  if (process.env.NODE_ENV === 'development') {
    transports.push(
      new winston.transports.File({
        filename: path.join(logDir, 'debug.log'),
        level: 'debug',
        format: combine(timestamp(), json()),
      })
    );
  }
}

// Crear el logger
const logger = winston.createLogger({
  level: config.logs.level,
  levels,
  format: winston.format.combine(
    winston.format.timestamp({
      format: 'YYYY-MM-DD HH:mm:ss',
    }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    winston.format.json()
  ),
  transports,
  exitOnError: false, // No salir en excepciones manejadas
});

// Stream para morgan
const stream = {
  write: (message) => {
    logger.http(message.trim());
  },
};

export { logger, stream };

// Función para registrar mensajes de error detallados
export const logError = (error, req = null) => {
  const errorInfo = {
    message: error.message,
    stack: error.stack,
    name: error.name,
    ...(error.code && { code: error.code }),
    ...(error.statusCode && { statusCode: error.statusCode }),
  };

  if (req) {
    errorInfo.request = {
      method: req.method,
      url: req.originalUrl,
      params: req.params,
      query: req.query,
      body: req.body,
      ip: req.ip,
      userAgent: req.get('user-agent'),
    };
  }

  logger.error(errorInfo);
};

// Función para registrar solicitudes HTTP
export const logRequest = (req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    
    logger.info({
      message: 'Request completed',
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
  });
  
  next();
};
