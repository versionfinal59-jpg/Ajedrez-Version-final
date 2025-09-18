import jwt from 'jsonwebtoken';
import { StatusCodes } from 'http-status-codes';
import { supabase } from '../server.js';
import { logger } from '../utils/logger.js';
import config from '../config/config.js';

// Middleware para verificar el token JWT
export const authenticateJWT = async (req, res, next) => {
  try {
    // Obtener el token del encabezado de autorización
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(StatusCodes.UNAUTHORIZED).json({
        success: false,
        message: 'No se proporcionó un token de autenticación',
      });
    }
    
    const token = authHeader.split(' ')[1];
    
    if (!token) {
      return res.status(StatusCodes.UNAUTHORIZED).json({
        success: false,
        message: 'Token no válido',
      });
    }
    
    // Verificar el token JWT
    const decoded = jwt.verify(token, config.jwt.secret);
    
    // Verificar el usuario en Supabase
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      logger.error('Error al verificar el usuario en Supabase:', error);
      return res.status(StatusCodes.UNAUTHORIZED).json({
        success: false,
        message: 'Usuario no autorizado',
      });
    }
    
    // Verificar si el ID del token coincide con el usuario en Supabase
    if (decoded.sub !== user.id) {
      return res.status(StatusCodes.FORBIDDEN).json({
        success: false,
        message: 'Token no válido para este usuario',
      });
    }
    
    // Agregar el usuario al objeto de solicitud
    req.user = {
      id: user.id,
      email: user.email,
      role: user.role || 'user',
    };
    
    next();
  } catch (error) {
    logger.error('Error en autenticación JWT:', error);
    
    if (error.name === 'TokenExpiredError') {
      return res.status(StatusCodes.UNAUTHORIZED).json({
        success: false,
        message: 'Token expirado',
        expiredAt: error.expiredAt,
      });
    }
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(StatusCodes.UNAUTHORIZED).json({
        success: false,
        message: 'Token inválido',
      });
    }
    
    next(error);
  }
};

// Middleware para verificar roles de usuario
export const authorize = (roles = []) => {
  // Si se pasa un solo rol, convertirlo en un array
  if (typeof roles === 'string') {
    roles = [roles];
  }
  
  return (req, res, next) => {
    if (roles.length && !roles.includes(req.user.role)) {
      return res.status(StatusCodes.FORBIDDEN).json({
        success: false,
        message: 'No tienes permisos para realizar esta acción',
      });
    }
    next();
  };
};

// Middleware para verificar si el usuario es el propietario del recurso
export const isOwner = (model, paramName = 'id') => {
  return async (req, res, next) => {
    try {
      const resourceId = req.params[paramName];
      const userId = req.user.id;
      
      // Buscar el recurso en la base de datos
      const { data: resource, error } = await supabase
        .from(model)
        .select('user_id')
        .eq('id', resourceId)
        .single();
      
      if (error || !resource) {
        return res.status(StatusCodes.NOT_FOUND).json({
          success: false,
          message: 'Recurso no encontrado',
        });
      }
      
      // Verificar si el usuario es el propietario
      if (resource.user_id !== userId && req.user.role !== 'admin') {
        return res.status(StatusCodes.FORBIDDEN).json({
          success: false,
          message: 'No tienes permiso para acceder a este recurso',
        });
      }
      
      next();
    } catch (error) {
      logger.error('Error en la verificación de propiedad:', error);
      next(error);
    }
  };
};

// Middleware para verificar el correo electrónico verificado
export const checkVerified = async (req, res, next) => {
  try {
    const { data: { user }, error } = await supabase.auth.getUser(req.user.id);
    
    if (error || !user) {
      return res.status(StatusCodes.UNAUTHORIZED).json({
        success: false,
        message: 'Usuario no encontrado',
      });
    }
    
    if (!user.email_confirmed_at) {
      return res.status(StatusCodes.FORBIDDEN).json({
        success: false,
        message: 'Por favor, verifica tu correo electrónico para continuar',
      });
    }
    
    next();
  } catch (error) {
    logger.error('Error al verificar el correo electrónico:', error);
    next(error);
  }
};

// Middleware para limitar la tasa de solicitudes por IP
export const rateLimiter = (options = {}) => {
  const defaultOptions = {
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 100, // límite de solicitudes por ventana
    message: 'Demasiadas solicitudes desde esta IP, por favor inténtalo de nuevo más tarde',
    ...options,
  };
  
  const store = new Map();
  
  return async (req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress;
    const now = Date.now();
    
    if (!store.has(ip)) {
      store.set(ip, {
        count: 1,
        resetTime: now + defaultOptions.windowMs,
      });
    } else {
      const entry = store.get(ip);
      
      if (now > entry.resetTime) {
        // Reiniciar el contador si ha pasado el tiempo de ventana
        entry.count = 1;
        entry.resetTime = now + defaultOptions.windowMs;
      } else if (entry.count >= defaultOptions.max) {
        // Límite excedido
        const retryAfter = Math.ceil((entry.resetTime - now) / 1000);
        
        res.set('Retry-After', retryAfter);
        return res.status(StatusCodes.TOO_MANY_REQUESTS).json({
          success: false,
          message: defaultOptions.message,
          retryAfter,
        });
      } else {
        // Incrementar el contador
        entry.count += 1;
      }
    }
    
    // Limpiar entradas antiguas periódicamente
    if (store.size > 1000) {
      const now = Date.now();
      for (const [ip, entry] of store.entries()) {
        if (now > entry.resetTime + 60000) { // 1 minuto después de la expiración
          store.delete(ip);
        }
      }
    }
    
    // Establecer encabezados de tasa límite
    const entry = store.get(ip);
    res.set({
      'X-RateLimit-Limit': defaultOptions.max,
      'X-RateLimit-Remaining': Math.max(0, defaultOptions.max - entry.count),
      'X-RateLimit-Reset': Math.ceil(entry.resetTime / 1000),
    });
    
    next();
  };
};
