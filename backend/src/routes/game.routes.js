import { Router } from 'express';
import { authenticateJWT, authorize } from '../middleware/auth.middleware.js';
import { validate, validateQuery } from '../middleware/validation.middleware.js';
import * as gameController from '../controllers/game.controller.js';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticateJWT);

// Crear una nueva partida
router.post('/', gameController.createGame);

// Unirse a una partida existente
router.post('/:gameId/join', gameController.joinGame);

// Realizar un movimiento en una partida
router.post('/:gameId/move', gameController.makeMove);

// Obtener detalles de una partida
router.get('/:gameId', gameController.getGame);

// Rendirse en una partida
router.post('/:gameId/resign', gameController.resignGame);

// Ofrecer tablas (empate)
router.post('/:gameId/offer-draw', gameController.offerDraw);

// Obtener partidas de un usuario
router.get('/user/:userId', validateQuery({
  limit: z.number().int().positive().max(100).optional(),
  offset: z.number().int().min(0).optional(),
  status: z.enum(['waiting', 'in_progress', 'completed', 'abandoned']).optional(),
}), gameController.getUserGames);

// Obtener partidas en curso
router.get('/', validateQuery({
  limit: z.number().int().positive().max(50).optional(),
  offset: z.number().int().min(0).optional(),
  status: z.enum(['waiting', 'in_progress']).optional(),
  gameType: z.enum(['standard', 'blitz', 'rapid', 'bullet', 'custom']).optional(),
  timeControlMin: z.number().int().min(1).optional(),
  timeControlMax: z.number().int().min(1).optional(),
}), async (req, res, next) => {
  try {
    const { 
      limit = 20, 
      offset = 0, 
      status = 'waiting',
      gameType,
      timeControlMin,
      timeControlMax,
    } = req.validatedData.query;

    // Construir la consulta
    let query = supabase
      .from('games')
      .select(
        `
        *,
        white_player:white_player_id (id, username, avatar_url, rating_standard, rating_rapid, rating_blitz),
        black_player:black_player_id (id, username, avatar_url, rating_standard, rating_rapid, rating_blitz)
        `,
        { count: 'exact' }
      )
      .eq('status', status)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    // Filtrar por tipo de juego si se especifica
    if (gameType) {
      query = query.eq('game_type', gameType);
    }

    // Filtrar por rango de tiempo de control si se especifica
    if (timeControlMin) {
      query = query.gte('time_control', timeControlMin);
    }
    if (timeControlMax) {
      query = query.lte('time_control', timeControlMax);
    }

    // Excluir partidas privadas a menos que el usuario sea un participante
    if (status === 'waiting') {
      query = query.or(`is_private.eq.false,white_player_id.eq.${req.user.id},black_player_id.eq.${req.user.id}`);
    }

    // Ejecutar la consulta
    const { data: games, error, count } = await query;

    if (error) throw error;

    res.status(200).json({
      success: true,
      data: games,
      pagination: {
        total: count,
        limit: parseInt(limit, 10),
        offset: parseInt(offset, 10),
      },
    });
  } catch (error) {
    next(error);
  }
});

// Rutas de administración (solo para administradores)
router.use(authorize(['admin']));

// Obtener todas las partidas (solo administradores)
router.get('/admin/all', async (req, res, next) => {
  try {
    const { limit = 50, offset = 0 } = req.query;

    const { data: games, error, count } = await supabase
      .from('games')
      .select(
        `
        *,
        white_player:white_player_id (id, username, email),
        black_player:black_player_id (id, username, email),
        winner:winner_id (id, username)
        `,
        { count: 'exact' }
      )
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    res.status(200).json({
      success: true,
      data: games,
      pagination: {
        total: count,
        limit: parseInt(limit, 10),
        offset: parseInt(offset, 10),
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
