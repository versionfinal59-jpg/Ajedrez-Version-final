import { StatusCodes } from 'http-status-codes';
import { logger } from '../utils/logger.js';

export const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || StatusCodes.INTERNAL_SERVER_ERROR;
  const message = err.message || 'Error interno del servidor';
  const stack = process.env.NODE_ENV === 'development' ? err.stack : {};

  // Log del error
  logger.error({
    message: message,
    status: statusCode,
    path: req.originalUrl,
    method: req.method,
    ip: req.ip,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });

  // Respuesta al cliente
  res.status(statusCode).json({
    success: false,
    status: statusCode,
    message: message,
    ...(process.env.NODE_ENV === 'development' && { stack }),
  });
};

export const notFound = (req, res, next) => {
  const error = new Error(`Ruta no encontrada - ${req.originalUrl}`);
  error.statusCode = StatusCodes.NOT_FOUND;
  next(error);
};

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export const errorConverter = (err, req, res, next) => {
  if (!err) {
    return next();
  }

  let error = err;
  let statusCode = error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR;
  let message = error.message || 'Error interno del servidor';

  // Manejo de errores de validación
  if (error.name === 'ValidationError') {
    statusCode = StatusCodes.BAD_REQUEST;
    message = Object.values(error.errors)
      .map((err) => err.message)
      .join('. ');
  }
  
  // Manejo de errores de JWT
  if (error.name === 'JsonWebTokenError') {
    statusCode = StatusCodes.UNAUTHORIZED;
    message = 'Token inválido';
  }
  
  if (error.name === 'TokenExpiredError') {
    statusCode = StatusCodes.UNAUTHORIZED;
    message = 'Token expirado';
  }
  
  // Manejo de errores de duplicados
  if (error.code === '23505') {
    statusCode = StatusCodes.CONFLICT;
    message = 'El recurso ya existe';
  }

  error.statusCode = statusCode;
  error.message = message;
  
  next(error);
};
