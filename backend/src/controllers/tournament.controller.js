import { StatusCodes } from 'http-status-codes';
import { v4 as uuidv4 } from 'uuid';
import { supabase } from '../server.js';
import { logger } from '../utils/logger.js';
import { Chess } from 'chess.js';

/**
 * Crea un nuevo torneo
 */
export const createTournament = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      name,
      description = '',
      startDate,
      maxPlayers,
      timeControl,
      increment,
      gameType = 'swiss',
      isPrivate = false,
      password = null,
    } = req.body;

    // Validar fechas
    const now = new Date();
    const tournamentStart = new Date(startDate);
    
    if (tournamentStart < now) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'La fecha de inicio debe ser en el futuro',
      });
    }

    // Crear el torneo en la base de datos
    const { data: tournament, error } = await supabase
      .from('tournaments')
      .insert([
        {
          name,
          description,
          start_date: tournamentStart.toISOString(),
          max_players: maxPlayers,
          time_control: timeControl,
          increment,
          game_type: gameType,
          is_private: isPrivate,
          password: password ? await bcrypt.hash(password, 10) : null,
          created_by: userId,
          status: 'upcoming',
          current_round: 0,
          total_rounds: gameType === 'round_robin' ? maxPlayers - 1 : Math.ceil(Math.log2(maxPlayers)),
        },
      ])
      .select()
      .single();

    if (error) throw error;

    // Inscribir al creador automáticamente
    await supabase
      .from('tournament_players')
      .insert([
        {
          tournament_id: tournament.id,
          user_id: userId,
          status: 'registered',
          joined_at: new Date().toISOString(),
        },
      ]);

    res.status(StatusCodes.CREATED).json({
      success: true,
      message: 'Torneo creado exitosamente',
      data: tournament,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Inscribe a un usuario en un torneo
 */
export const joinTournament = async (req, res, next) => {
  try {
    const { tournamentId } = req.params;
    const userId = req.user.id;
    const { password } = req.body;

    // Obtener información del torneo
    const { data: tournament, error: tournamentError } = await supabase
      .from('tournaments')
      .select('*')
      .eq('id', tournamentId)
      .single();

    if (tournamentError || !tournament) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: 'Torneo no encontrado',
      });
    }

    // Verificar si el torneo ya comenzó
    if (tournament.status !== 'upcoming') {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'No puedes unirte a un torneo que ya ha comenzado',
      });
    }

    // Verificar si el torneo está lleno
    const { count: playerCount } = await supabase
      .from('tournament_players')
      .select('*', { count: 'exact', head: true })
      .eq('tournament_id', tournamentId);

    if (playerCount >= tournament.max_players) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'El torneo está lleno',
      });
    }

    // Verificar si el usuario ya está inscrito
    const { data: existingPlayer } = await supabase
      .from('tournament_players')
      .select('*')
      .eq('tournament_id', tournamentId)
      .eq('user_id', userId)
      .single();

    if (existingPlayer) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'Ya estás inscrito en este torneo',
      });
    }

    // Verificar contraseña si el torneo es privado
    if (tournament.is_private) {
      const isPasswordValid = await bcrypt.compare(password || '', tournament.password || '');
      if (!isPasswordValid) {
        return res.status(StatusCodes.UNAUTHORIZED).json({
          success: false,
          message: 'Contraseña incorrecta',
        });
      }
    }

    // Inscribir al usuario
    await supabase
      .from('tournament_players')
      .insert([
        {
          tournament_id: tournamentId,
          user_id: userId,
          status: 'registered',
          joined_at: new Date().toISOString(),
        },
      ]);

    res.status(StatusCodes.OK).json({
      success: true,
      message: 'Te has inscrito al torneo exitosamente',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Inicia un torneo
 */
export const startTournament = async (req, res, next) => {
  try {
    const { tournamentId } = req.params;
    const userId = req.user.id;

    // Obtener información del torneo
    const { data: tournament, error: tournamentError } = await supabase
      .from('tournaments')
      .select('*')
      .eq('id', tournamentId)
      .single();

    if (tournamentError || !tournament) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: 'Torneo no encontrado',
      });
    }

    // Verificar permisos
    if (tournament.created_by !== userId && !req.user.roles?.includes('admin')) {
      return res.status(StatusCodes.FORBIDDEN).json({
        success: false,
        message: 'No tienes permiso para iniciar este torneo',
      });
    }

    // Verificar si el torneo ya comenzó
    if (tournament.status !== 'upcoming') {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'El torneo ya ha comenzado o ha finalizado',
      });
    }

    // Obtener lista de jugadores inscritos
    const { data: players, error: playersError } = await supabase
      .from('tournament_players')
      .select('user_id')
      .eq('tournament_id', tournamentId);

    if (playersError) throw playersError;

    // Verificar número mínimo de jugadores
    if (players.length < 2) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'Se requieren al menos 2 jugadores para comenzar el torneo',
      });
    }

    // Actualizar estado del torneo
    const { error: updateError } = await supabase
      .from('tournaments')
      .update({
        status: 'in_progress',
        current_round: 1,
        started_at: new Date().toISOString(),
      })
      .eq('id', tournamentId);

    if (updateError) throw updateError;

    // Generar emparejamientos para la primera ronda
    await generatePairings(tournamentId, 1, players.map(p => p.user_id));

    res.status(StatusCodes.OK).json({
      success: true,
      message: 'Torneo iniciado exitosamente',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Genera los emparejamientos para una ronda del torneo
 */
const generatePairings = async (tournamentId, round, playerIds) => {
  // Implementar lógica de emparejamiento según el tipo de torneo
  // Este es un ejemplo básico de emparejamiento suizo
  
  // Mezclar aleatoriamente los jugadores para la primera ronda
  if (round === 1) {
    const shuffledPlayers = [...playerIds].sort(() => Math.random() - 0.5);
    
    // Crear partidas para cada par de jugadores
    const pairings = [];
    for (let i = 0; i < shuffledPlayers.length; i += 2) {
      if (i + 1 < shuffledPlayers.length) {
        pairings.push({
          tournament_id: tournamentId,
          round,
          white_player_id: shuffledPlayers[i],
          black_player_id: shuffledPlayers[i + 1],
          status: 'scheduled',
          scheduled_time: new Date().toISOString(),
        });
      } else {
        // Si hay un número impar de jugadores, uno recibe un bye
        pairings.push({
          tournament_id: tournamentId,
          round,
          white_player_id: shuffledPlayers[i],
          black_player_id: null, // Bye
          status: 'bye',
          result: '1-0', // Victoria por bye
          completed_at: new Date().toISOString(),
        });
      }
    }
    
    // Guardar los emparejamientos en la base de datos
    await supabase
      .from('tournament_games')
      .insert(pairings);
      
  } else {
    // Para rondas posteriores, implementar lógica de emparejamiento suizo
    // basada en puntuaciones, colores previos, etc.
    // (implementación más compleja)
  }
};

/**
 * Obtiene los detalles de un torneo
 */
export const getTournament = async (req, res, next) => {
  try {
    const { tournamentId } = req.params;

    // Obtener información del torneo
    const { data: tournament, error: tournamentError } = await supabase
      .from('tournaments')
      .select(
        `
        *,
        created_by:created_by (id, username, avatar_url),
        players:players!inner (
          user_id,
          user:user_id (id, username, avatar_url, rating_standard, rating_rapid, rating_blitz),
          status,
          score,
          tiebreak1,
          tiebreak2,
          tiebreak3,
          tiebreak4
        ),
        games:games (
          id,
          round,
          white_player_id,
          black_player_id,
          white_player:white_player_id (id, username, avatar_url),
          black_player:black_player_id (id, username, avatar_url),
          status,
          result,
          white_score,
          black_score,
          pgn,
          started_at,
          completed_at
        )
        `
      )
      .eq('id', tournamentId)
      .single();

    if (tournamentError || !tournament) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: 'Torneo no encontrado',
      });
    }

    // Ordenar jugadores por puntuación (de mayor a menor)
    tournament.players.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.tiebreak1 !== a.tiebreak1) return b.tiebreak1 - a.tiebreak1;
      if (b.tiebreak2 !== a.tiebreak2) return b.tiebreak2 - a.tiebreak2;
      if (b.tiebreak3 !== a.tiebreak3) return b.tiebreak3 - a.tiebreak3;
      return b.tiebreak4 - a.tiebreak4;
    });

    // Agregar posición (ranking)
    tournament.players = tournament.players.map((player, index) => ({
      ...player,
      position: index + 1,
    }));

    // Agrupar partidas por ronda
    const gamesByRound = {};
    tournament.games.forEach(game => {
      if (!gamesByRound[game.round]) {
        gamesByRound[game.round] = [];
      }
      gamesByRound[game.round].push(game);
    });
    
    tournament.gamesByRound = gamesByRound;
    delete tournament.games;

    res.status(StatusCodes.OK).json({
      success: true,
      data: tournament,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Obtiene la lista de torneos
 */
export const getTournaments = async (req, res, next) => {
  try {
    const { status, limit = 10, offset = 0 } = req.query;

    // Construir consulta base
    let query = supabase
      .from('tournaments')
      .select(
        `
        *,
        created_by:created_by (id, username, avatar_url),
        player_count:players!inner (count)
        `,
        { count: 'exact' }
      )
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    // Filtrar por estado si se especifica
    if (status) {
      query = query.eq('status', status);
    }

    // Ejecutar consulta
    const { data: tournaments, error, count } = await query;

    if (error) throw error;

    res.status(StatusCodes.OK).json({
      success: true,
      data: tournaments,
      pagination: {
        total: count,
        limit: parseInt(limit, 10),
        offset: parseInt(offset, 10),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Actualiza los resultados de una partida de torneo
 */
export const updateGameResult = async (req, res, next) => {
  try {
    const { tournamentId, gameId } = req.params;
    const { result, pgn } = req.body;
    const userId = req.user.id;

    // Verificar que el torneo existe y está en curso
    const { data: tournament, error: tournamentError } = await supabase
      .from('tournaments')
      .select('status, current_round')
      .eq('id', tournamentId)
      .single();

    if (tournamentError || !tournament) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: 'Torneo no encontrado',
      });
    }

    if (tournament.status !== 'in_progress') {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'El torneo no está en curso',
      });
    }

    // Obtener la partida
    const { data: game, error: gameError } = await supabase
      .from('tournament_games')
      .select('*')
      .eq('id', gameId)
      .eq('tournament_id', tournamentId)
      .single();

    if (gameError || !game) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: 'Partida no encontrada',
      });
    }

    // Verificar que el usuario sea un jugador de la partida o un administrador
    const isPlayer = game.white_player_id === userId || game.black_player_id === userId;
    const isAdmin = req.user.roles?.includes('admin');
    const isTournamentAdmin = await isTournamentOrganizer(tournamentId, userId);

    if (!isPlayer && !isAdmin && !isTournamentAdmin) {
      return res.status(StatusCodes.FORBIDDEN).json({
        success: false,
        message: 'No tienes permiso para actualizar esta partida',
      });
    }

    // Actualizar la partida
    const updateData = {
      result,
      status: 'completed',
      completed_at: new Date().toISOString(),
    };

    if (pgn) {
      updateData.pgn = pgn;
    }

    // Calcular puntuaciones según el resultado
    let whiteScore = 0.5; // Empate por defecto
    let blackScore = 0.5;

    if (result === '1-0') {
      whiteScore = 1;
      blackScore = 0;
    } else if (result === '0-1') {
      whiteScore = 0;
      blackScore = 1;
    }

    updateData.white_score = whiteScore;
    updateData.black_score = blackScore;

    // Actualizar la partida en la base de datos
    const { error: updateError } = await supabase
      .from('tournament_games')
      .update(updateData)
      .eq('id', gameId);

    if (updateError) throw updateError;

    // Actualizar las puntuaciones de los jugadores en el torneo
    await updatePlayerScores(tournamentId, game.white_player_id, game.black_player_id, whiteScore, blackScore);

    // Verificar si todas las partidas de la ronda actual han terminado
    await checkRoundCompletion(tournamentId, tournament.current_round);

    res.status(StatusCodes.OK).json({
      success: true,
      message: 'Resultado de la partida actualizado exitosamente',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Verifica si un usuario es el organizador de un torneo
 */
const isTournamentOrganizer = async (tournamentId, userId) => {
  const { data: tournament, error } = await supabase
    .from('tournaments')
    .select('created_by')
    .eq('id', tournamentId)
    .eq('created_by', userId)
    .single();

  return !error && tournament !== null;
};

/**
 * Actualiza las puntuaciones de los jugadores en un torneo
 */
const updatePlayerScores = async (tournamentId, whitePlayerId, blackPlayerId, whiteScore, blackScore) => {
  // Actualizar puntuación del jugador blanco
  if (whitePlayerId) {
    await supabase.rpc('update_tournament_score', {
      p_tournament_id: tournamentId,
      p_user_id: whitePlayerId,
      p_score: whiteScore,
    });
  }

  // Actualizar puntuación del jugador negro
  if (blackPlayerId) {
    await supabase.rpc('update_tournament_score', {
      p_tournament_id: tournamentId,
      p_user_id: blackPlayerId,
      p_score: blackScore,
    });
  }
};

/**
 * Verifica si todas las partidas de una ronda han terminado
 * y avanza al siguiente round si es necesario
 */
const checkRoundCompletion = async (tournamentId, currentRound) => {
  // Obtener todas las partidas de la ronda actual
  const { data: games, error } = await supabase
    .from('tournament_games')
    .select('id, status')
    .eq('tournament_id', tournamentId)
    .eq('round', currentRound);

  if (error || !games.length) return;

  // Verificar si todas las partidas han terminado
  const allGamesCompleted = games.every(game => 
    game.status === 'completed' || game.status === 'bye'
  );

  if (allGamesCompleted) {
    // Verificar si es la última ronda
    const { data: tournament } = await supabase
      .from('tournaments')
      .select('total_rounds')
      .eq('id', tournamentId)
      .single();

    if (currentRound >= tournament.total_rounds) {
      // Torneo completado
      await supabase
        .from('tournaments')
        .update({
          status: 'completed',
          completed_at: new Date().toISOString(),
        })
        .eq('id', tournamentId);
    } else {
      // Avanzar a la siguiente ronda
      const nextRound = currentRound + 1;
      await supabase
        .from('tournaments')
        .update({ current_round: nextRound })
        .eq('id', tournamentId);

      // Generar emparejamientos para la siguiente ronda
      // (implementación simplificada)
      const { data: players } = await supabase
        .from('tournament_players')
        .select('user_id, score')
        .eq('tournament_id', tournamentId)
        .order('score', { ascending: false });

      if (players && players.length > 0) {
        await generatePairings(tournamentId, nextRound, players.map(p => p.user_id));
      }
    }
  }
};
