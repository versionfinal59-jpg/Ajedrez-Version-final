import { Server } from 'socket.io';
import { createServer } from 'http';
import { logger } from '../utils/logger.js';
import { supabase } from '../server.js';
import { authenticateJWT } from '../middleware/auth.middleware.js';

// Mapa para almacenar las conexiones de Socket.IO por ID de usuario
const userSockets = new Map();

// Inicializar servidor de WebSocket
const initWebSocket = (app) => {
  const server = createServer(app);
  const io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || '*',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Middleware de autenticación para WebSocket
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('No se proporcionó token de autenticación'));
      }

      // Verificar el token JWT
      const { data: { user }, error } = await supabase.auth.getUser(token);
      
      if (error || !user) {
        return next(new Error('Token inválido o expirado'));
      }

      // Adjuntar el usuario al socket para su uso posterior
      socket.user = user;
      next();
    } catch (error) {
      logger.error('Error en autenticación WebSocket:', error);
      next(new Error('Error de autenticación'));
    }
  });

  // Manejar conexiones de clientes
  io.on('connection', (socket) => {
    const userId = socket.user.id;
    logger.info(`Cliente WebSocket conectado: ${userId}`);

    // Almacenar la conexión del usuario
    userSockets.set(userId, socket);

    // Unir al usuario a sus salas de juego
    socket.join(`user_${userId}`);

    // Manejar suscripciones a canales
    socket.on('subscribe', (channels) => {
      if (Array.isArray(channels)) {
        channels.forEach(channel => {
          socket.join(channel);
          logger.debug(`Usuario ${userId} suscrito a ${channel}`);
        });
      }
    });

    // Manejar cancelación de suscripciones
    socket.on('unsubscribe', (channels) => {
      if (Array.isArray(channels)) {
        channels.forEach(channel => {
          socket.leave(channel);
          logger.debug(`Usuario ${userId} canceló suscripción a ${channel}`);
        });
      }
    });

    // Manejar desconexión
    socket.on('disconnect', () => {
      logger.info(`Cliente WebSocket desconectado: ${userId}`);
      userSockets.delete(userId);
    });
  });

  // Retornar el servidor HTTP para que pueda ser usado por Express
  return server;
};

// Enviar notificación a un usuario específico
const notifyUser = (userId, event, data) => {
  const socket = userSockets.get(userId);
  if (socket) {
    socket.emit(event, data);
    logger.debug(`Notificación enviada a usuario ${userId}: ${event}`);
  } else {
    logger.debug(`Usuario ${userId} no está conectado para recibir: ${event}`);
  }
};

// Enviar notificación a múltiples usuarios
const notifyUsers = (userIds, event, data) => {
  userIds.forEach(userId => notifyUser(userId, event, data));
};

// Enviar notificación a una sala específica (ej: partida o torneo)
const notifyRoom = (room, event, data) => {
  io.to(room).emit(event, data);
  logger.debug(`Notificación enviada a sala ${room}: ${event}`);
};

// Notificaciones específicas para el juego
const gameNotifications = {
  // Notificar movimiento realizado
  moveMade: (gameId, moveData) => {
    notifyRoom(`game_${gameId}`, 'game:move', moveData);
  },

  // Notificar inicio de partida
  gameStarted: (gameId, gameData) => {
    notifyRoom(`game_${gameId}`, 'game:started', gameData);
  },

  // Notificar fin de partida
  gameEnded: (gameId, result) => {
    notifyRoom(`game_${gameId}`, 'game:ended', result);
  },

  // Notificar oferta de tablas
  drawOffered: (gameId, fromUserId) => {
    notifyRoom(`game_${gameId}`, 'game:draw_offered', { fromUserId });
  },

  // Notificar oferta de revancha
  rematchOffered: (gameId, fromUserId) => {
    notifyRoom(`game_${gameId}`, 'game:rematch_offered', { fromUserId });
  },
};

// Notificaciones específicas para torneos
const tournamentNotifications = {
  // Notificar inicio de torneo
  tournamentStarted: (tournamentId, tournamentData) => {
    notifyRoom(`tournament_${tournamentId}`, 'tournament:started', tournamentData);
  },

  // Notificar nuevo emparejamiento
  pairingsGenerated: (tournamentId, round, pairings) => {
    notifyRoom(
      `tournament_${tournamentId}`, 
      'tournament:pairings_generated', 
      { round, pairings }
    );
  },

  // Notificar resultado de partida
  gameResult: (tournamentId, gameId, result) => {
    notifyRoom(
      `tournament_${tournamentId}`, 
      'tournament:game_result', 
      { gameId, result }
    );
  },

  // Notificar fin de ronda
  roundCompleted: (tournamentId, round) => {
    notifyRoom(
      `tournament_${tournamentId}`, 
      'tournament:round_completed', 
      { round }
    );
  },

  // Notificar fin de torneo
  tournamentEnded: (tournamentId, winners) => {
    notifyRoom(
      `tournament_${tournamentId}`, 
      'tournament:ended', 
      { winners }
    );
  },
};

// Notificaciones de chat
const chatNotifications = {
  // Nuevo mensaje en chat global
  newGlobalMessage: (message) => {
    notifyRoom('global_chat', 'chat:new_message', message);
  },

  // Nuevo mensaje en chat de partida
  newGameMessage: (gameId, message) => {
    notifyRoom(`game_chat_${gameId}`, 'chat:game_message', message);
  },

  // Nuevo mensaje en chat de torneo
  newTournamentMessage: (tournamentId, message) => {
    notifyRoom(
      `tournament_chat_${tournamentId}`, 
      'chat:tournament_message', 
      message
    );
  },

  // Usuario escribiendo
  userTyping: (userId, gameId = null, tournamentId = null) => {
    const data = { userId };
    if (gameId) {
      notifyRoom(`game_chat_${gameId}`, 'chat:user_typing', data);
    } else if (tournamentId) {
      notifyRoom(`tournament_chat_${tournamentId}`, 'chat:user_typing', data);
    } else {
      notifyRoom('global_chat', 'chat:user_typing', data);
    }
  },
};

// Notificaciones del sistema
const systemNotifications = {
  // Notificación general del sistema
  info: (userId, message, options = {}) => {
    notifyUser(userId, 'system:info', { message, ...options });
  },

  // Notificación de error
  error: (userId, message, error = null) => {
    notifyUser(userId, 'system:error', { 
      message, 
      error: error ? error.message : null 
    });
  },

  // Notificación de éxito
  success: (userId, message) => {
    notifyUser(userId, 'system:success', { message });
  },

  // Notificación de advertencia
  warning: (userId, message) => {
    notifyUser(userId, 'system:warning', { message });
  },
};

export {
  initWebSocket,
  notifyUser,
  notifyUsers,
  notifyRoom,
  gameNotifications,
  tournamentNotifications,
  chatNotifications,
  systemNotifications,
};
