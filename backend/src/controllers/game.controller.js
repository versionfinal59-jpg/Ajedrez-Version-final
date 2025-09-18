import { StatusCodes } from 'http-status-codes';
import { Chess } from 'chess.js';
import { v4 as uuidv4 } from 'uuid';
import { supabase } from '../server.js';
import { logger } from '../utils/logger.js';
import config from '../config/config.js';

// Crear una nueva partida
export const createGame = async (req, res, next) => {
  try {
    const { gameType = 'standard', timeControl = 600, increment = 0, opponentId = null } = req.body;
    const userId = req.user.id;

    // Validar el tipo de juego
    const validGameTypes = ['standard', 'blitz', 'rapid', 'bullet', 'custom'];
    if (!validGameTypes.includes(gameType)) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'Tipo de juego no válido',
        validGameTypes,
      });
    }

    // Crear una nueva partida en la base de datos
    const { data: game, error } = await supabase
      .from('games')
      .insert([
        {
          white_player_id: userId,
          black_player_id: opponentId,
          game_type: gameType,
          time_control: timeControl,
          increment,
          status: 'waiting',
          fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', // Posición inicial
          pgn: '',
          created_by: userId,
        },
      ])
      .select()
      .single();

    if (error) throw error;

    // Si hay un oponente, notificarle
    if (opponentId) {
      // Aquí podrías implementar notificaciones en tiempo real
      logger.info(`Nueva partida creada contra el usuario ${opponentId}`);
    }

    res.status(StatusCodes.CREATED).json({
      success: true,
      message: 'Partida creada exitosamente',
      data: game,
    });
  } catch (error) {
    next(error);
  }
};

// Unirse a una partida existente
export const joinGame = async (req, res, next) => {
  try {
    const { gameId } = req.params;
    const userId = req.user.id;

    // Verificar si la partida existe y está esperando jugadores
    const { data: game, error: gameError } = await supabase
      .from('games')
      .select('*')
      .eq('id', gameId)
      .eq('status', 'waiting')
      .single();

    if (gameError || !game) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: 'Partida no encontrada o ya está en curso',
      });
    }

    // Verificar si el usuario ya está en la partida
    if (game.white_player_id === userId || game.black_player_id === userId) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'Ya estás en esta partida',
      });
    }

    // Unirse a la partida como jugador negro si hay espacio
    let updateData = {};
    if (!game.black_player_id) {
      updateData.black_player_id = userId;
    } else if (!game.white_player_id) {
      updateData.white_player_id = userId;
    } else {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'La partida ya está llena',
      });
    }

    // Actualizar la partida
    updateData.status = 'in_progress';
    updateData.started_at = new Date().toISOString();

    const { data: updatedGame, error: updateError } = await supabase
      .from('games')
      .update(updateData)
      .eq('id', gameId)
      .select()
      .single();

    if (updateError) throw updateError;

    // Notificar a los jugadores sobre el inicio de la partida
    // Aquí podrías implementar notificaciones en tiempo real

    res.status(StatusCodes.OK).json({
      success: true,
      message: 'Te has unido a la partida exitosamente',
      data: updatedGame,
    });
  } catch (error) {
    next(error);
  }
};

// Realizar un movimiento en una partida
export const makeMove = async (req, res, next) => {
  try {
    const { gameId } = req.params;
    const { from, to, promotion = null } = req.body;
    const userId = req.user.id;

    // Obtener la partida
    const { data: game, error: gameError } = await supabase
      .from('games')
      .select('*')
      .eq('id', gameId)
      .single();

    if (gameError || !game) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: 'Partida no encontrada',
      });
    }

    // Verificar que la partida esté en curso
    if (game.status !== 'in_progress') {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'La partida no está en curso',
      });
    }

    // Verificar que el usuario sea un jugador de la partida
    if (game.white_player_id !== userId && game.black_player_id !== userId) {
      return res.status(StatusCodes.FORBIDDEN).json({
        success: false,
        message: 'No eres un jugador de esta partida',
      });
    }

    // Cargar el estado actual del juego
    const chess = new Chess(game.fen);
    
    // Verificar que sea el turno del jugador
    const playerColor = game.white_player_id === userId ? 'w' : 'b';
    if (chess.turn() !== playerColor) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'No es tu turno',
      });
    }

    // Intentar realizar el movimiento
    let move;
    try {
      move = promotion 
        ? chess.move({ from, to, promotion })
        : chess.move({ from, to });
    } catch (error) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'Movimiento no válido',
        error: error.message,
      });
    }

    // Actualizar el estado del juego
    const newFen = chess.fen();
    const newPgn = chess.pgn();
    
    // Verificar si el juego ha terminado
    let gameStatus = 'in_progress';
    let result = null;
    let winnerId = null;
    
    if (chess.isGameOver()) {
      if (chess.isCheckmate()) {
        gameStatus = 'completed';
        result = playerColor === 'w' ? 'white_wins' : 'black_wins';
        winnerId = playerColor === 'w' ? game.white_player_id : game.black_player_id;
      } else if (chess.isDraw()) {
        gameStatus = 'completed';
        result = 'draw';
      } else if (chess.isStalemate()) {
        gameStatus = 'completed';
        result = 'stalemate';
      } else if (chess.isThreefoldRepetition()) {
        gameStatus = 'completed';
        result = 'draw_threefold';
      } else if (chess.isInsufficientMaterial()) {
        gameStatus = 'completed';
        result = 'draw_insufficient_material';
      } else if (chess.isDraw()) {
        gameStatus = 'completed';
        result = 'draw';
      }
    }

    // Actualizar la partida en la base de datos
    const updateData = {
      fen: newFen,
      pgn: newPgn,
      status: gameStatus,
      result,
      winner_id: winnerId,
      updated_at: new Date().toISOString(),
    };

    if (gameStatus === 'completed') {
      updateData.ended_at = new Date().toISOString();
    }

    const { data: updatedGame, error: updateError } = await supabase
      .from('games')
      .update(updateData)
      .eq('id', gameId)
      .select()
      .single();

    if (updateError) throw updateError;

    // Registrar el movimiento en la base de datos
    await supabase
      .from('moves')
      .insert([
        {
          game_id: gameId,
          player_id: userId,
          move_number: chess.history().length,
          move_san: move.san,
          move_uci: move.from + move.to + (move.promotion || ''),
          fen_before: game.fen,
          fen_after: newFen,
          time_spent: 0, // Aquí podrías implementar el cálculo del tiempo
        },
      ]);

    // Notificar a los jugadores sobre el movimiento
    // Aquí podrías implementar notificaciones en tiempo real

    res.status(StatusCodes.OK).json({
      success: true,
      message: 'Movimiento realizado exitosamente',
      data: {
        move,
        game: updatedGame,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Obtener detalles de una partida
export const getGame = async (req, res, next) => {
  try {
    const { gameId } = req.params;
    const userId = req.user.id;

    // Obtener la partida
    const { data: game, error: gameError } = await supabase
      .from('games')
      .select(`
        *,
        white_player:white_player_id (id, username, avatar_url, rating_standard, rating_rapid, rating_blitz),
        black_player:black_player_id (id, username, avatar_url, rating_standard, rating_rapid, rating_blitz),
        winner:winner_id (id, username, avatar_url)
      `)
      .eq('id', gameId)
      .single();

    if (gameError || !game) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: 'Partida no encontrada',
      });
    }

    // Verificar que el usuario tenga permiso para ver la partida
    if (
      game.white_player_id !== userId && 
      game.black_player_id !== userId &&
      !req.user.roles?.includes('admin')
    ) {
      return res.status(StatusCodes.FORBIDDEN).json({
        success: false,
        message: 'No tienes permiso para ver esta partida',
      });
    }

    // Obtener el historial de movimientos
    const { data: moves, error: movesError } = await supabase
      .from('moves')
      .select('*')
      .eq('game_id', gameId)
      .order('move_number', { ascending: true });

    if (movesError) throw movesError;

    // Formatear la respuesta
    const response = {
      ...game,
      moves,
      current_turn: new Chess(game.fen).turn() === 'w' ? 'white' : 'black',
      is_player: game.white_player_id === userId || game.black_player_id === userId,
      player_color: game.white_player_id === userId ? 'white' : 'black',
    };

    res.status(StatusCodes.OK).json({
      success: true,
      data: response,
    });
  } catch (error) {
    next(error);
  }
};

// Rendirse en una partida
export const resignGame = async (req, res, next) => {
  try {
    const { gameId } = req.params;
    const userId = req.user.id;

    // Obtener la partida
    const { data: game, error: gameError } = await supabase
      .from('games')
      .select('*')
      .eq('id', gameId)
      .eq('status', 'in_progress')
      .single();

    if (gameError || !game) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: 'Partida en curso no encontrada',
      });
    }

    // Verificar que el usuario sea un jugador de la partida
    if (game.white_player_id !== userId && game.black_player_id !== userId) {
      return res.status(StatusCodes.FORBIDDEN).json({
        success: false,
        message: 'No eres un jugador de esta partida',
      });
    }

    // Determinar el ganador
    const winnerId = game.white_player_id === userId ? game.black_player_id : game.white_player_id;
    const result = game.white_player_id === userId ? 'black_wins' : 'white_wins';

    // Actualizar la partida
    const { data: updatedGame, error: updateError } = await supabase
      .from('games')
      .update({
        status: 'completed',
        result,
        winner_id: winnerId,
        ended_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', gameId)
      .select()
      .single();

    if (updateError) throw updateError;

    // Notificar a los jugadores sobre la rendición
    // Aquí podrías implementar notificaciones en tiempo real

    res.status(StatusCodes.OK).json({
      success: true,
      message: 'Te has rendido en la partida',
      data: updatedGame,
    });
  } catch (error) {
    next(error);
  }
};

// Ofrecer tablas (empate)
export const offerDraw = async (req, res, next) => {
  try {
    const { gameId } = req.params;
    const userId = req.user.id;

    // Obtener la partida
    const { data: game, error: gameError } = await supabase
      .from('games')
      .select('*')
      .eq('id', gameId)
      .eq('status', 'in_progress')
      .single();

    if (gameError || !game) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: 'Partida en curso no encontrada',
      });
    }

    // Verificar que el usuario sea un jugador de la partida
    if (game.white_player_id !== userId && game.black_player_id !== userId) {
      return res.status(StatusCodes.FORBIDDEN).json({
        success: false,
        message: 'No eres un jugador de esta partida',
      });
    }

    // Aquí podrías implementar la lógica para ofrecer tablas
    // Por ahora, simplemente actualizamos la partida como empate
    const { data: updatedGame, error: updateError } = await supabase
      .from('games')
      .update({
        status: 'completed',
        result: 'draw_agreement',
        ended_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', gameId)
      .select()
      .single();

    if (updateError) throw updateError;

    // Notificar a los jugadores sobre la oferta de tablas
    // Aquí podrías implementar notificaciones en tiempo real

    res.status(StatusCodes.OK).json({
      success: true,
      message: 'Has ofrecido tablas',
      data: updatedGame,
    });
  } catch (error) {
    next(error);
  }
};

// Obtener partidas de un usuario
export const getUserGames = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { limit = 10, offset = 0, status = null } = req.query;
    
    // Verificar si el usuario está viendo sus propias partidas
    const isCurrentUser = userId === req.user.id;
    
    // Construir la consulta
    let query = supabase
      .from('games')
      .select(
        `
        *,
        white_player:white_player_id (id, username, avatar_url, rating_standard, rating_rapid, rating_blitz),
        black_player:black_player_id (id, username, avatar_url, rating_standard, rating_rapid, rating_blitz),
        winner:winner_id (id, username, avatar_url)
        `,
        { count: 'exact' }
      )
      .or(`white_player_id.eq.${userId},black_player_id.eq.${userId}`)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    
    // Filtrar por estado si se especifica
    if (status) {
      query = query.eq('status', status);
    }
    
    // Ejecutar la consulta
    const { data: games, error, count } = await query;
    
    if (error) throw error;
    
    // Formatear la respuesta
    const response = {
      success: true,
      data: games,
      pagination: {
        total: count,
        limit: parseInt(limit, 10),
        offset: parseInt(offset, 10),
      },
    };
    
    res.status(StatusCodes.OK).json(response);
  } catch (error) {
    next(error);
  }
};
