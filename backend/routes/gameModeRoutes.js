/**
 * Rutas para la API de modos de juego
 */

const express = require('express');
const router = express.Router();
const { check } = require('express-validator');
const gameModeController = require('../controllers/gameModeController');
const authMiddleware = require('../middleware/auth');

// Middleware de autenticación para todas las rutas
router.use(authMiddleware);

/**
 * @swagger
 * tags:
 *   name: GameModes
 *   description: API para gestión de modos de juego
 */

// Obtener todos los modos de juego disponibles
router.get('/', gameModeController.getGameModes);

// Inicializar un juego con un modo específico
router.post('/:mode/initialize', gameModeController.initializeGameMode);

// Validar un movimiento según las reglas del modo de juego
router.post('/:mode/validate-move', [
  check('gameState').notEmpty().withMessage('Estado del juego requerido'),
  check('move').notEmpty().withMessage('Movimiento requerido')
], gameModeController.validateMove);

// Obtener un puzzle de entrenamiento
router.get('/puzzles', gameModeController.getPuzzle);

// Obtener un entrenamiento específico
router.get('/training', gameModeController.getTraining);

module.exports = router;