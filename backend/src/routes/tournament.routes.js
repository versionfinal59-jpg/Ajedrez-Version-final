import { Router } from 'express';
import { authenticateJWT, authorize } from '../middleware/auth.middleware.js';
import { validate, validateQuery } from '../middleware/validation.middleware.js';
import * as tournamentController from '../controllers/tournament.controller.js';
import { z } from 'zod';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticateJWT);

// Esquema de validación para la creación de torneos
const createTournamentSchema = z.object({
  name: z.string().min(3, 'El nombre debe tener al menos 3 caracteres'),
  description: z.string().optional(),
  startDate: z.string().datetime('La fecha de inicio debe ser una fecha válida'),
  maxPlayers: z.number().int().min(2, 'Debe haber al menos 2 jugadores'),
  timeControl: z.number().int().min(1, 'El tiempo de control debe ser mayor a 0'),
  increment: z.number().int().min(0, 'El incremento no puede ser negativo'),
  gameType: z.enum(['swiss', 'round_robin', 'single_elimination', 'double_elimination']).default('swiss'),
  isPrivate: z.boolean().default(false),
  password: z.string().optional(),
});

// Esquema de validación para unirse a un torneo
const joinTournamentSchema = z.object({
  password: z.string().optional(),
});

// Esquema de validación para actualizar resultados de partida
const updateGameResultSchema = z.object({
  result: z.enum(['1-0', '0-1', '1/2-1/2']),
  pgn: z.string().optional(),
});

// Crear un nuevo torneo
router.post(
  '/',
  validate(createTournamentSchema),
  tournamentController.createTournament
);

// Obtener lista de torneos
router.get(
  '/',
  validateQuery({
    status: z.enum(['upcoming', 'in_progress', 'completed', 'cancelled']).optional(),
    limit: z.number().int().positive().max(50).default(10),
    offset: z.number().int().min(0).default(0),
  }),
  tournamentController.getTournaments
);

// Obtener detalles de un torneo
router.get('/:tournamentId', tournamentController.getTournament);

// Unirse a un torneo
router.post(
  '/:tournamentId/join',
  validate(joinTournamentSchema),
  tournamentController.joinTournament
);

// Iniciar un torneo (solo creador o administrador)
router.post('/:tournamentId/start', tournamentController.startTournament);

// Actualizar resultado de una partida de torneo
router.put(
  '/:tournamentId/games/:gameId/result',
  validate(updateGameResultSchema),
  tournamentController.updateGameResult
);

// RUTAS DE ADMINISTRACIÓN (solo para administradores)
router.use(authorize(['admin']));

// Actualizar torneo
router.put('/:tournamentId', (req, res) => {
  // Implementar actualización de torneo
  res.status(200).json({ message: 'Torneo actualizado' });
});

// Cancelar torneo
router.post('/:tournamentId/cancel', async (req, res, next) => {
  try {
    const { tournamentId } = req.params;
    
    // Actualizar estado del torneo a cancelado
    const { error } = await supabase
      .from('tournaments')
      .update({ 
        status: 'cancelled',
        cancelled_at: new Date().toISOString() 
      })
      .eq('id', tournamentId);
      
    if (error) throw error;
    
    res.status(200).json({ 
      success: true, 
      message: 'Torneo cancelado exitosamente' 
    });
  } catch (error) {
    next(error);
  }
});

// Eliminar torneo
router.delete('/:tournamentId', async (req, res, next) => {
  try {
    const { tournamentId } = req.params;
    
    // Eliminar torneo (esto debería estar en un transaction con eliminación en cascada)
    const { error } = await supabase
      .from('tournaments')
      .delete()
      .eq('id', tournamentId);
      
    if (error) throw error;
    
    res.status(200).json({ 
      success: true, 
      message: 'Torneo eliminado exitosamente' 
    });
  } catch (error) {
    next(error);
  }
});

// Obtener estadísticas de torneos
router.get('/stats/overview', async (req, res, next) => {
  try {
    // Obtener conteo de torneos por estado
    const { data: statusCounts, error: statusError } = await supabase
      .from('tournaments')
      .select('status, count(*)')
      .group('status');
      
    if (statusError) throw statusError;
    
    // Obtener torneos recientes
    const { data: recentTournaments, error: recentError } = await supabase
      .from('tournaments')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5);
      
    if (recentError) throw recentError;
    
    // Obtener jugadores más activos en torneos
    const { data: activePlayers, error: playersError } = await supabase
      .from('tournament_players')
      .select('user_id, users!inner(username, avatar_url), count(*)')
      .group('user_id, users(username, avatar_url)')
      .order('count', { ascending: false })
      .limit(5);
      
    if (playersError) throw playersError;
    
    res.status(200).json({
      success: true,
      data: {
        statusCounts,
        recentTournaments,
        activePlayers,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
