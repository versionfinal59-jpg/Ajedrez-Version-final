/**
 * Controlador para gestión de modos de juego
 */

const { validationResult } = require('express-validator');
const gameModeService = require('../src/services/gameMode.service');
const logger = require('../src/utils/logger');

/**
 * @swagger
 * /api/game-modes:
 *   get:
 *     summary: Obtener todos los modos de juego disponibles
 *     tags: [GameModes]
 *     responses:
 *       200:
 *         description: Lista de modos de juego
 *       500:
 *         description: Error del servidor
 */
exports.getGameModes = async (req, res) => {
  try {
    const modes = gameModeService.getAvailableModes();
    
    res.status(200).json({
      modes
    });
  } catch (error) {
    logger.error('Error al obtener modos de juego:', error);
    res.status(500).json({ message: 'Error al obtener modos de juego' });
  }
};

/**
 * @swagger
 * /api/game-modes/{mode}/initialize:
 *   post:
 *     summary: Inicializar un juego con un modo específico
 *     tags: [GameModes]
 *     parameters:
 *       - in: path
 *         name: mode
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               options:
 *                 type: object
 *     responses:
 *       200:
 *         description: Configuración inicial del juego
 *       400:
 *         description: Modo de juego inválido
 *       500:
 *         description: Error del servidor
 */
exports.initializeGameMode = async (req, res) => {
  try {
    const { mode } = req.params;
    const { options } = req.body;
    
    // Validar que el modo exista
    const availableModes = gameModeService.getAvailableModes();
    if (!availableModes.includes(mode)) {
      return res.status(400).json({ message: 'Modo de juego inválido' });
    }
    
    // Inicializar juego con el modo seleccionado
    const gameConfig = gameModeService.initializeGame(mode, options);
    
    res.status(200).json({
      mode,
      config: gameConfig
    });
  } catch (error) {
    logger.error(`Error al inicializar modo de juego ${req.params.mode}:`, error);
    res.status(500).json({ message: 'Error al inicializar modo de juego' });
  }
};

/**
 * @swagger
 * /api/game-modes/{mode}/validate-move:
 *   post:
 *     summary: Validar un movimiento según las reglas del modo de juego
 *     tags: [GameModes]
 *     parameters:
 *       - in: path
 *         name: mode
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               gameState:
 *                 type: object
 *               move:
 *                 type: object
 *     responses:
 *       200:
 *         description: Resultado de la validación
 *       400:
 *         description: Datos inválidos
 *       500:
 *         description: Error del servidor
 */
exports.validateMove = async (req, res) => {
  try {
    // Validar entrada
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    
    const { mode } = req.params;
    const { gameState, move } = req.body;
    
    // Validar que el modo exista
    const availableModes = gameModeService.getAvailableModes();
    if (!availableModes.includes(mode)) {
      return res.status(400).json({ message: 'Modo de juego inválido' });
    }
    
    // Validar movimiento según el modo de juego
    const result = gameModeService.validateMove(mode, gameState, move);
    
    res.status(200).json(result);
  } catch (error) {
    logger.error(`Error al validar movimiento en modo ${req.params.mode}:`, error);
    res.status(500).json({ message: 'Error al validar movimiento' });
  }
};

/**
 * @swagger
 * /api/game-modes/puzzles:
 *   get:
 *     summary: Obtener un puzzle de entrenamiento
 *     tags: [GameModes]
 *     parameters:
 *       - in: query
 *         name: difficulty
 *         schema:
 *           type: string
 *           enum: [easy, medium, hard]
 *     responses:
 *       200:
 *         description: Puzzle generado
 *       500:
 *         description: Error del servidor
 */
exports.getPuzzle = async (req, res) => {
  try {
    const { difficulty = 'medium' } = req.query;
    
    // Inicializar juego de puzzle
    const gameConfig = gameModeService.initializeGame('puzzle', { difficulty });
    
    res.status(200).json({
      puzzle: gameConfig.puzzle,
      fen: gameConfig.fen,
      turn: gameConfig.turn
    });
  } catch (error) {
    logger.error('Error al generar puzzle:', error);
    res.status(500).json({ message: 'Error al generar puzzle' });
  }
};

/**
 * @swagger
 * /api/game-modes/training:
 *   get:
 *     summary: Obtener un entrenamiento específico
 *     tags: [GameModes]
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [endgame, opening, tactics]
 *     responses:
 *       200:
 *         description: Entrenamiento generado
 *       500:
 *         description: Error del servidor
 */
exports.getTraining = async (req, res) => {
  try {
    const { type = 'endgame' } = req.query;
    
    // Inicializar juego de entrenamiento
    const gameConfig = gameModeService.initializeGame('training', { type });
    
    res.status(200).json({
      training: gameConfig.training,
      fen: gameConfig.fen,
      turn: gameConfig.turn
    });
  } catch (error) {
    logger.error('Error al generar entrenamiento:', error);
    res.status(500).json({ message: 'Error al generar entrenamiento' });
  }
};