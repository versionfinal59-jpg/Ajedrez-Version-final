/**
 * Servicio para gestionar conexiones WebSocket y partidas en tiempo real
 */

const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');
const config = require('../config/config');
const logger = require('../utils/logger');
const Game = require('../../models/Game');
const User = require('../../models/User');

class SocketService {
  constructor() {
    this.io = null;
    this.activeGames = new Map();
    this.userSockets = new Map();
  }

  /**
   * Inicializa el servicio de WebSockets
   * @param {Object} server - Servidor HTTP
   */
  initialize(server) {
    this.io = socketIo(server, {
      cors: {
        origin: config.corsOrigins,
        methods: ['GET', 'POST'],
        credentials: true
      }
    });

    // Middleware de autenticación
    this.io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth.token;
        if (!token) {
          return next(new Error('Autenticación requerida'));
        }

        const decoded = jwt.verify(token, config.jwt.secret);
        socket.user = decoded;
        
        // Actualizar estado de usuario a "online"
        await User.findByIdAndUpdate(decoded.id, { status: 'online', lastActive: new Date() });
        
        next();
      } catch (error) {
        logger.error('Error de autenticación en socket:', error);
        next(new Error('Token inválido'));
      }
    });

    this.setupEventHandlers();
    logger.info('Servicio de WebSockets inicializado');
  }

  /**
   * Configura los manejadores de eventos
   */
  setupEventHandlers() {
    this.io.on('connection', (socket) => {
      const userId = socket.user.id;
      logger.info(`Usuario conectado: ${userId}`);
      
      // Registrar socket del usuario
      this.userSockets.set(userId, socket);
      
      // Unirse a sala personal
      socket.join(`user:${userId}`);

      // Eventos de partida
      socket.on('game:join', (gameId) => this.handleJoinGame(socket, gameId));
      socket.on('game:move', (data) => this.handleGameMove(socket, data));
      socket.on('game:chat', (data) => this.handleGameChat(socket, data));
      socket.on('game:resign', (gameId) => this.handleGameResign(socket, gameId));
      socket.on('game:draw-offer', (gameId) => this.handleDrawOffer(socket, gameId));
      socket.on('game:draw-response', (data) => this.handleDrawResponse(socket, data));
      
      // Desconexión
      socket.on('disconnect', () => this.handleDisconnect(socket));
    });
  }

  /**
   * Maneja la unión a una partida
   * @param {Object} socket - Socket del cliente
   * @param {String} gameId - ID de la partida
   */
  async handleJoinGame(socket, gameId) {
    try {
      const userId = socket.user.id;
      const game = await Game.findById(gameId);
      
      if (!game) {
        return socket.emit('error', { message: 'Partida no encontrada' });
      }
      
      // Verificar si el usuario es participante
      const isWhite = game.white.id === userId;
      const isBlack = game.black.id === userId;
      
      if (!isWhite && !isBlack && !game.spectators.includes(userId)) {
        // Si no es jugador, añadir como espectador
        if (game.allowSpectators) {
          game.spectators.push(userId);
          await game.save();
        } else {
          return socket.emit('error', { message: 'Esta partida no permite espectadores' });
        }
      }
      
      // Unirse a la sala de la partida
      socket.join(`game:${gameId}`);
      
      // Enviar estado actual de la partida
      socket.emit('game:state', {
        gameId,
        fen: game.fen,
        pgn: game.pgn,
        turn: game.turn,
        status: game.status,
        timeWhite: game.timeWhite,
        timeBlack: game.timeBlack,
        lastMove: game.lastMove
      });
      
    } catch (error) {
      logger.error('Error al unirse a partida:', error);
      socket.emit('error', { message: 'Error al unirse a la partida' });
    }
  }

  /**
   * Maneja un movimiento en la partida
   * @param {Object} socket - Socket del cliente
   * @param {Object} data - Datos del movimiento
   */
  async handleGameMove(socket, data) {
    try {
      const { gameId, move, fen, pgn } = data;
      const userId = socket.user.id;
      
      const game = await Game.findById(gameId);
      if (!game) {
        return socket.emit('error', { message: 'Partida no encontrada' });
      }
      
      // Verificar si es el turno del jugador
      const isWhite = game.white.id === userId;
      const isBlack = game.black.id === userId;
      
      if ((game.turn === 'w' && !isWhite) || (game.turn === 'b' && !isBlack)) {
        return socket.emit('error', { message: 'No es tu turno' });
      }
      
      // Actualizar estado de la partida
      game.fen = fen;
      game.pgn = pgn;
      game.turn = game.turn === 'w' ? 'b' : 'w';
      game.lastMove = move;
      game.lastMoveTime = new Date();
      
      // Verificar fin de partida
      if (data.isCheckmate) {
        game.status = 'finished';
        game.result = isWhite ? '1-0' : '0-1';
        game.winner = userId;
      } else if (data.isDraw) {
        game.status = 'finished';
        game.result = '1/2-1/2';
      }
      
      await game.save();
      
      // Notificar a todos los participantes
      this.io.to(`game:${gameId}`).emit('game:move', {
        move,
        fen,
        pgn,
        turn: game.turn,
        status: game.status,
        result: game.result
      });
      
    } catch (error) {
      logger.error('Error al procesar movimiento:', error);
      socket.emit('error', { message: 'Error al procesar el movimiento' });
    }
  }

  /**
   * Maneja mensajes de chat en la partida
   * @param {Object} socket - Socket del cliente
   * @param {Object} data - Datos del mensaje
   */
  async handleGameChat(socket, data) {
    try {
      const { gameId, message } = data;
      const userId = socket.user.id;
      
      const game = await Game.findById(gameId);
      if (!game) {
        return socket.emit('error', { message: 'Partida no encontrada' });
      }
      
      // Añadir mensaje al chat
      const chatMessage = {
        userId,
        username: socket.user.username,
        message,
        timestamp: new Date()
      };
      
      game.chat.push(chatMessage);
      await game.save();
      
      // Notificar a todos los participantes
      this.io.to(`game:${gameId}`).emit('game:chat', chatMessage);
      
    } catch (error) {
      logger.error('Error al enviar mensaje de chat:', error);
      socket.emit('error', { message: 'Error al enviar mensaje' });
    }
  }

  /**
   * Maneja la rendición de un jugador
   * @param {Object} socket - Socket del cliente
   * @param {String} gameId - ID de la partida
   */
  async handleGameResign(socket, gameId) {
    try {
      const userId = socket.user.id;
      
      const game = await Game.findById(gameId);
      if (!game) {
        return socket.emit('error', { message: 'Partida no encontrada' });
      }
      
      // Verificar si el usuario es jugador
      const isWhite = game.white.id === userId;
      const isBlack = game.black.id === userId;
      
      if (!isWhite && !isBlack) {
        return socket.emit('error', { message: 'No eres jugador de esta partida' });
      }
      
      // Actualizar estado de la partida
      game.status = 'finished';
      game.result = isWhite ? '0-1' : '1-0';
      game.winner = isWhite ? game.black.id : game.white.id;
      
      await game.save();
      
      // Notificar a todos los participantes
      this.io.to(`game:${gameId}`).emit('game:resigned', {
        userId,
        color: isWhite ? 'white' : 'black',
        result: game.result
      });
      
    } catch (error) {
      logger.error('Error al procesar rendición:', error);
      socket.emit('error', { message: 'Error al procesar rendición' });
    }
  }

  /**
   * Maneja una oferta de tablas
   * @param {Object} socket - Socket del cliente
   * @param {String} gameId - ID de la partida
   */
  async handleDrawOffer(socket, gameId) {
    try {
      const userId = socket.user.id;
      
      const game = await Game.findById(gameId);
      if (!game) {
        return socket.emit('error', { message: 'Partida no encontrada' });
      }
      
      // Verificar si el usuario es jugador
      const isWhite = game.white.id === userId;
      const isBlack = game.black.id === userId;
      
      if (!isWhite && !isBlack) {
        return socket.emit('error', { message: 'No eres jugador de esta partida' });
      }
      
      // Notificar al oponente
      const opponentId = isWhite ? game.black.id : game.white.id;
      const opponentSocket = this.userSockets.get(opponentId);
      
      if (opponentSocket) {
        opponentSocket.emit('game:draw-offer', {
          gameId,
          offeredBy: {
            userId,
            username: socket.user.username
          }
        });
      }
      
    } catch (error) {
      logger.error('Error al procesar oferta de tablas:', error);
      socket.emit('error', { message: 'Error al procesar oferta de tablas' });
    }
  }

  /**
   * Maneja la respuesta a una oferta de tablas
   * @param {Object} socket - Socket del cliente
   * @param {Object} data - Datos de la respuesta
   */
  async handleDrawResponse(socket, data) {
    try {
      const { gameId, accepted } = data;
      const userId = socket.user.id;
      
      const game = await Game.findById(gameId);
      if (!game) {
        return socket.emit('error', { message: 'Partida no encontrada' });
      }
      
      if (accepted) {
        // Actualizar estado de la partida
        game.status = 'finished';
        game.result = '1/2-1/2';
        
        await game.save();
        
        // Notificar a todos los participantes
        this.io.to(`game:${gameId}`).emit('game:draw-accepted', {
          result: '1/2-1/2'
        });
      } else {
        // Notificar rechazo al oponente
        const opponentId = game.white.id === userId ? game.black.id : game.white.id;
        const opponentSocket = this.userSockets.get(opponentId);
        
        if (opponentSocket) {
          opponentSocket.emit('game:draw-declined');
        }
      }
      
    } catch (error) {
      logger.error('Error al procesar respuesta de tablas:', error);
      socket.emit('error', { message: 'Error al procesar respuesta de tablas' });
    }
  }

  /**
   * Maneja la desconexión de un usuario
   * @param {Object} socket - Socket del cliente
   */
  async handleDisconnect(socket) {
    try {
      const userId = socket.user.id;
      logger.info(`Usuario desconectado: ${userId}`);
      
      // Eliminar socket del usuario
      this.userSockets.delete(userId);
      
      // Actualizar estado de usuario a "offline"
      await User.findByIdAndUpdate(userId, { status: 'offline', lastActive: new Date() });
      
    } catch (error) {
      logger.error('Error al manejar desconexión:', error);
    }
  }
}

module.exports = new SocketService();