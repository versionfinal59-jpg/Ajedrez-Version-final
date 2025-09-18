const Tournament = require('../models/Tournament');
const bracketService = require('../src/services/bracket.service');
const { validationResult } = require('express-validator');

/**
 * @swagger
 * /api/tournaments:
 *   post:
 *     summary: Crear un nuevo torneo
 *     tags: [Tournaments]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - startDate
 *               - gameMode
 *             properties:
 *               name:
 *                 type: string
 *               startDate:
 *                 type: string
 *                 format: date-time
 *               gameMode:
 *                 type: string
 *               maxParticipants:
 *                 type: integer
 *               timeControl:
 *                 type: string
 *     responses:
 *       201:
 *         description: Torneo creado exitosamente
 */
exports.createTournament = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, startDate, gameMode, maxParticipants, timeControl } = req.body;
    
    // Crear torneo en la base de datos
    const tournament = await Tournament.create({
      name,
      startDate,
      gameMode,
      maxParticipants: maxParticipants || 8,
      timeControl: timeControl || 'rapid',
      createdBy: req.user.id,
      status: 'registration',
      participants: [],
      bracket: null
    });

    res.status(201).json({ 
      message: 'Torneo creado exitosamente', 
      tournamentId: tournament.id 
    });
  } catch (error) {
    console.error('Error al crear torneo:', error);
    res.status(500).json({ message: 'Error al crear torneo' });
  }
};

/**
 * @swagger
 * /api/tournaments/{id}:
 *   get:
 *     summary: Obtener información de un torneo
 *     tags: [Tournaments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Datos del torneo
 */
exports.getTournament = async (req, res) => {
  try {
    const tournamentId = req.params.id;
    
    const tournament = await Tournament.findById(tournamentId);
    
    if (!tournament) {
      return res.status(404).json({ message: 'Torneo no encontrado' });
    }
    
    res.json({ tournament });
  } catch (error) {
    console.error('Error al obtener torneo:', error);
    res.status(500).json({ message: 'Error al obtener torneo' });
  }
};

/**
 * @swagger
 * /api/tournaments/{id}/join:
 *   post:
 *     summary: Unirse a un torneo
 *     tags: [Tournaments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Unido al torneo exitosamente
 */
exports.joinTournament = async (req, res) => {
  try {
    const tournamentId = req.params.id;
    const userId = req.user.id;
    
    const tournament = await Tournament.findById(tournamentId);
    
    if (!tournament) {
      return res.status(404).json({ message: 'Torneo no encontrado' });
    }
    
    if (tournament.status !== 'registration') {
      return res.status(400).json({ message: 'El torneo no está en fase de registro' });
    }
    
    if (tournament.participants.length >= tournament.maxParticipants) {
      return res.status(400).json({ message: 'El torneo está completo' });
    }
    
    if (tournament.participants.some(p => p.id === userId)) {
      return res.status(400).json({ message: 'Ya estás registrado en este torneo' });
    }
    
    // Añadir participante
    tournament.participants.push({
      id: userId,
      name: req.user.username,
      rating: req.user.rating || 1200
    });
    
    await tournament.save();
    
    res.json({ message: 'Te has unido al torneo exitosamente' });
  } catch (error) {
    console.error('Error al unirse al torneo:', error);
    res.status(500).json({ message: 'Error al unirse al torneo' });
  }
};

/**
 * @swagger
 * /api/tournaments/{id}/standings:
 *   get:
 *     summary: Obtener clasificación del torneo
 *     tags: [Tournaments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Clasificación del torneo
 */
exports.getStandings = async (req, res) => {
  try {
    const tournamentId = req.params.id;
    
    const tournament = await Tournament.findById(tournamentId);
    
    if (!tournament) {
      return res.status(404).json({ message: 'Torneo no encontrado' });
    }
    
    res.json({ standings: tournament.bracket || { message: 'Torneo aún no iniciado' } });
  } catch (error) {
    console.error('Error al obtener clasificación:', error);
    res.status(500).json({ message: 'Error al obtener clasificación' });
  }
};

/**
 * @swagger
 * /api/tournaments/{id}/start:
 *   post:
 *     summary: Iniciar un torneo
 *     tags: [Tournaments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Torneo iniciado exitosamente
 */
exports.startTournament = async (req, res) => {
  try {
    const tournamentId = req.params.id;
    
    const tournament = await Tournament.findById(tournamentId);
    
    if (!tournament) {
      return res.status(404).json({ message: 'Torneo no encontrado' });
    }
    
    if (tournament.status !== 'registration') {
      return res.status(400).json({ message: 'El torneo no está en fase de registro' });
    }
    
    if (tournament.participants.length < 2) {
      return res.status(400).json({ message: 'Se necesitan al menos 2 participantes para iniciar el torneo' });
    }
    
    // Generar bracket
    const bracket = bracketService.generateJsonBracket(tournament.participants, {
      tournamentType: 'single-elimination',
      seeding: 'random'
    });
    
    // Actualizar torneo
    tournament.bracket = bracket;
    tournament.status = 'in_progress';
    
    await tournament.save();
    
    res.json({ 
      message: 'Torneo iniciado exitosamente',
      bracket
    });
  } catch (error) {
    console.error('Error al iniciar torneo:', error);
    res.status(500).json({ message: 'Error al iniciar torneo' });
  }
};

/**
 * @swagger
 * /api/tournaments/{id}/bracket:
 *   get:
 *     summary: Obtener bracket del torneo
 *     tags: [Tournaments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: format
 *         schema:
 *           type: string
 *           enum: [json, ascii]
 *         default: json
 *     responses:
 *       200:
 *         description: Bracket del torneo
 */
exports.getBracket = async (req, res) => {
  try {
    const tournamentId = req.params.id;
    const format = req.query.format || 'json';
    
    const tournament = await Tournament.findById(tournamentId);
    
    if (!tournament) {
      return res.status(404).json({ message: 'Torneo no encontrado' });
    }
    
    if (!tournament.bracket) {
      return res.status(404).json({ message: 'El torneo aún no tiene un bracket generado' });
    }
    
    if (format === 'ascii') {
      const asciiBracket = bracketService.generateAsciiBracket(tournament.bracket);
      return res.send(asciiBracket);
    }
    
    res.json({ bracket: tournament.bracket });
  } catch (error) {
    console.error('Error al obtener bracket:', error);
    res.status(500).json({ message: 'Error al obtener bracket' });
  }
};

/**
 * @swagger
 * /api/tournaments/{id}/matches/{matchId}/result:
 *   post:
 *     summary: Actualizar resultado de una partida
 *     tags: [Tournaments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: matchId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - winnerId
 *               - score
 *             properties:
 *               winnerId:
 *                 type: string
 *               score:
 *                 type: object
 *     responses:
 *       200:
 *         description: Resultado actualizado exitosamente
 */
exports.updateMatchResult = async (req, res) => {
  try {
    const tournamentId = req.params.id;
    const matchId = req.params.matchId;
    const { winnerId, score } = req.body;
    
    const tournament = await Tournament.findById(tournamentId);
    
    if (!tournament) {
      return res.status(404).json({ message: 'Torneo no encontrado' });
    }
    
    if (!tournament.bracket) {
      return res.status(404).json({ message: 'El torneo aún no tiene un bracket generado' });
    }
    
    // Actualizar resultado
    const updatedBracket = bracketService.updateMatchResult(tournament.bracket, matchId, {
      winnerId,
      score
    });
    
    tournament.bracket = updatedBracket;
    
    // Verificar si el torneo ha terminado
    const finalRound = updatedBracket.rounds[updatedBracket.rounds.length - 1];
    const finalMatch = finalRound.matches[0];
    
    if (finalMatch.status === 'completed') {
      tournament.status = 'completed';
      tournament.winner = finalMatch.winner;
    }
    
    await tournament.save();
    
    res.json({ 
      message: 'Resultado actualizado exitosamente',
      bracket: updatedBracket
    });
  } catch (error) {
    console.error('Error al actualizar resultado:', error);
    res.status(500).json({ message: 'Error al actualizar resultado' });
  }
};
