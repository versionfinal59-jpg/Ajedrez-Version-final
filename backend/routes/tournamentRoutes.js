const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const tournamentController = require('../controllers/tournamentController');
const authMiddleware = require('../src/middleware/authMiddleware');

/**
 * @swagger
 * tags:
 *   name: Tournaments
 *   description: API para gestión de torneos
 */

// Middleware de autenticación para todas las rutas de torneos
router.use(authMiddleware);

// Crear un nuevo torneo
router.post(
  '/',
  [
    body('name').notEmpty().withMessage('El nombre es obligatorio'),
    body('startDate').isISO8601().withMessage('La fecha de inicio debe ser válida'),
    body('gameMode').notEmpty().withMessage('El modo de juego es obligatorio')
  ],
  tournamentController.createTournament
);

// Obtener información de un torneo
router.get('/:id', tournamentController.getTournament);

// Unirse a un torneo
router.post('/:id/join', tournamentController.joinTournament);

// Obtener clasificación de un torneo
router.get('/:id/standings', tournamentController.getStandings);

// Iniciar un torneo
router.post('/:id/start', tournamentController.startTournament);

// Obtener bracket de un torneo
router.get('/:id/bracket', tournamentController.getBracket);

// Actualizar resultado de una partida
router.post(
  '/:id/matches/:matchId/result',
  [
    body('winnerId').notEmpty().withMessage('El ID del ganador es obligatorio'),
    body('score').isObject().withMessage('La puntuación debe ser un objeto')
  ],
  tournamentController.updateMatchResult
);

module.exports = router;