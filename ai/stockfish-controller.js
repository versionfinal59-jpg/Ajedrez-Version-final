const BaseAI = require('./BaseAI');

/**
 * IA: Stockfish Controller - Controla a todos los bots ajustando dificultad
 * Motor principal que gestiona diferentes niveles de dificultad
 */
class StockfishController extends BaseAI {
  constructor(difficulty = 5) {
    super(difficulty);
    this.name = 'Stockfish';
    this.description = 'Motor principal basado en Stockfish. Controla a todos los bots, ajustando dificultad desde principiante hasta profesional.';
    this.style = 'adaptive';
    
    // Configuración de niveles de dificultad
    this.difficultyLevels = {
      1: { name: 'Principiante', depth: 1, time: 10, errors: 0.4, rating: 600 },
      2: { name: 'Casual', depth: 2, time: 50, errors: 0.3, rating: 900 },
      3: { name: 'Amateur', depth: 3, time: 100, errors: 0.25, rating: 1200 },
      4: { name: 'Club', depth: 4, time: 200, errors: 0.2, rating: 1500 },
      5: { name: 'Intermedio', depth: 5, time: 500, errors: 0.15, rating: 1800 },
      6: { name: 'Avanzado', depth: 6, time: 1000, errors: 0.1, rating: 2000 },
      7: { name: 'Experto', depth: 8, time: 2000, errors: 0.08, rating: 2200 },
      8: { name: 'Maestro', depth: 10, time: 3000, errors: 0.05, rating: 2400 },
      9: { name: 'Gran Maestro', depth: 12, time: 5000, errors: 0.03, rating: 2600 },
      10: { name: 'Súper GM', depth: 15, time: 8000, errors: 0.01, rating: 2800 }
    };
    
    // Configuración del motor
    this.engineConfig = {
      multiPV: 3,           // Número de variantes principales a considerar
      contempt: 0,          // Factor de desprecio hacia tablas
      analysisTime: 1000,   // Tiempo por movimiento en ms
      threads: 1,           // Número de hilos de procesamiento
      hash: 64,             // Tamaño de tabla hash en MB
      ponder: false         // Pensar durante el turno del oponente
    };
    
    // Sistema de personalidades que puede emular
    this.personalities = {
      'aggressive': {
        contempt: 20,
        attackWeight: 1.5,
        riskTolerance: 0.8,
        sacrificeThreshold: 0.6
      },
      'positional': {
        contempt: -10,
        attackWeight: 0.8,
        riskTolerance: 0.3,
        pawnStructureWeight: 1.4
      },
      'balanced': {
        contempt: 0,
        attackWeight: 1.0,
        riskTolerance: 0.5,
        adaptability: 1.2
      },
      'defensive': {
        contempt: -20,
        attackWeight: 0.6,
        riskTolerance: 0.2,
        solidityWeight: 1.6
      }
    };
    
    // Estadísticas de rendimiento
    this.statistics = {
      movesCalculated: 0,
      averageDepth: 0,
      timeSpent: 0,
      accuracy: 0,
      bestMoves: 0,
      blunders: 0
    };
  }

  /**
   * Obtiene el mejor movimiento con el nivel de dificultad configurado
   * @param {string} fen - Posición FEN
   * @param {Object} options - Opciones adicionales
   * @returns {Promise<Object>} Mejor movimiento encontrado
   */
  async getBestMove(fen, options = {}) {
    const startTime = Date.now();
    
    // Configurar parámetros basados en la dificultad
    const config = this.configureDifficulty(this.difficulty, options);
    
    // Inicializar posición
    this.initialize(fen);
    
    // Obtener movimientos candidatos
    const candidates = await this.generateCandidates(config);
    
    // Aplicar filtros de dificultad
    const filteredCandidates = this.applyDifficultyFilters(candidates, config);
    
    // Seleccionar el mejor movimiento
    const bestMove = this.selectBestMove(filteredCandidates, config);
    
    // Actualizar estadísticas
    this.updateStatistics(Date.now() - startTime, bestMove, candidates);
    
    return {
      move: bestMove.move,
      evaluation: bestMove.evaluation,
      depth: config.depth,
      nodes: bestMove.nodes || 0,
      time: Date.now() - startTime,
      pv: bestMove.pv || [],
      multipv: filteredCandidates.slice(0, 3),
      difficulty: this.difficulty,
      confidence: this.calculateConfidence(bestMove, candidates)
    };
  }

  /**
   * Configura parámetros basados en la dificultad
   * @param {number} level - Nivel de dificultad (1-10)
   * @param {Object} options - Opciones adicionales
   * @returns {Object} Configuración calculada
   */
  configureDifficulty(level, options) {
    const diffConfig = this.difficultyLevels[level] || this.difficultyLevels[5];
    
    return {
      depth: options.depth || diffConfig.depth,
      time: options.time || diffConfig.time,
      errorRate: diffConfig.errors,
      rating: diffConfig.rating,
      personality: options.personality || 'balanced',
      contempt: options.contempt || 0,
      multiPV: Math.min(options.multiPV || 3, level <= 3 ? 1 : 3),
      randomness: Math.max(0, (6 - level) * 0.1) // Más aleatoriedad en niveles bajos
    };
  }

  /**
   * Genera movimientos candidatos
   * @param {Object} config - Configuración del motor
   * @returns {Promise<Array>} Lista de candidatos evaluados
   */
  async generateCandidates(config) {
    const moves = this.engine.moves({ verbose: true });
    const candidates = [];
    
    for (const move of moves) {
      // Hacer movimiento temporalmente
      this.engine.move(move);
      
      // Evaluar posición
      const evaluation = await this.evaluatePosition(config);
      
      // Deshacer movimiento
      this.engine.undo();
      
      candidates.push({
        move: move.san,
        from: move.from,
        to: move.to,
        piece: move.piece,
        captured: move.captured || null,
        evaluation: this.engine.turn() === 'w' ? evaluation : -evaluation,
        nodes: evaluation.nodes || 0,
        depth: config.depth,
        pv: evaluation.pv || [move.san],
        flags: move.flags
      });
    }
    
    // Ordenar por evaluación
    candidates.sort((a, b) => b.evaluation - a.evaluation);
    
    return candidates;
  }

  /**
   * Evalúa una posición con la profundidad configurada
   * @param {Object} config - Configuración de evaluación
   * @returns {Promise<Object>} Evaluación de la posición
   */
  async evaluatePosition(config) {
    // Simulación de evaluación de Stockfish
    // En implementación real, aquí se usaría el motor Stockfish real
    
    const evaluation = {
      score: this.staticEvaluation(),
      nodes: Math.pow(config.depth, 3) * 100, // Simulación de nodos explorados
      depth: config.depth,
      pv: [],
      time: config.time
    };
    
    // Añadir variabilidad basada en la profundidad
    const depthBonus = config.depth * 10;
    evaluation.score += Math.random() * depthBonus - depthBonus / 2;
    
    return evaluation;
  }

  /**
   * Evaluación estática de la posición
   * @returns {number} Evaluación en centipeones
   */
  staticEvaluation() {
    let score = 0;
    
    // Evaluación de material
    score += this.evaluateMaterial();
    
    // Evaluación posicional
    score += this.evaluatePositional();
    
    // Evaluación de seguridad del rey
    score += this.evaluateKingSafety();
    
    // Evaluación de movilidad
    score += this.evaluateMobility();
    
    // Evaluación de estructura de peones
    score += this.evaluatePawnStructure();
    
    return Math.round(score);
  }

  /**
   * Aplica filtros de dificultad a los candidatos
   * @param {Array} candidates - Movimientos candidatos
   * @param {Object} config - Configuración de dificultad
   * @returns {Array} Candidatos filtrados
   */
  applyDifficultyFilters(candidates, config) {
    let filtered = [...candidates];
    
    // En niveles bajos, introducir errores ocasionales
    if (Math.random() < config.errorRate) {
      // Seleccionar un movimiento subóptimo ocasionalmente
      const randomIndex = Math.floor(Math.random() * Math.min(5, filtered.length));
      if (randomIndex > 0) {
        const suboptimal = filtered[randomIndex];
        filtered[0] = suboptimal;
      }
    }
    
    // Aplicar personalidad del motor
    const personality = this.personalities[config.personality] || this.personalities.balanced;
    filtered = this.applyPersonality(filtered, personality);
    
    // Añadir aleatoriedad para niveles bajos
    if (config.randomness > 0) {
      filtered = this.addRandomness(filtered, config.randomness);
    }
    
    return filtered.slice(0, config.multiPV);
  }

  /**
   * Aplica una personalidad específica a la selección de movimientos
   * @param {Array} candidates - Candidatos
   * @param {Object} personality - Configuración de personalidad
   * @returns {Array} Candidatos ajustados
   */
  applyPersonality(candidates, personality) {
    return candidates.map(candidate => {
      let adjustedEval = candidate.evaluation;
      
      // Ajustar evaluación basada en personalidad
      if (personality.attackWeight && this.isAttackingMove(candidate)) {
        adjustedEval *= personality.attackWeight;
      }
      
      if (personality.riskTolerance) {
        const risk = this.calculateRisk(candidate);
        if (risk > 0.5 && personality.riskTolerance < 0.5) {
          adjustedEval *= 0.8; // Penalizar movimientos arriesgados
        } else if (risk > 0.5 && personality.riskTolerance > 0.7) {
          adjustedEval *= 1.2; // Premiar movimientos arriesgados
        }
      }
      
      return { ...candidate, evaluation: adjustedEval };
    }).sort((a, b) => b.evaluation - a.evaluation);
  }

  /**
   * Añade aleatoriedad a la selección
   * @param {Array} candidates - Candidatos
   * @param {number} randomnessFactor - Factor de aleatoriedad (0-1)
   * @returns {Array} Candidatos con aleatoriedad
   */
  addRandomness(candidates, randomnessFactor) {
    return candidates.map(candidate => ({
      ...candidate,
      evaluation: candidate.evaluation + (Math.random() - 0.5) * 200 * randomnessFactor
    })).sort((a, b) => b.evaluation - a.evaluation);
  }

  /**
   * Selecciona el mejor movimiento de los candidatos
   * @param {Array} candidates - Candidatos filtrados
   * @param {Object} config - Configuración
   * @returns {Object} Mejor movimiento
   */
  selectBestMove(candidates, config) {
    if (candidates.length === 0) {
      return { move: 'a1a1', evaluation: 0 }; // Movimiento por defecto (nunca debería pasar)
    }
    
    let selected = candidates[0];
    
    // Aplicar lógica de selección adicional
    if (config.depth <= 3 && candidates.length > 1) {
      // En niveles bajos, ocasionalmente elegir el segundo mejor
      if (Math.random() < 0.1) {
        selected = candidates[1];
      }
    }
    
    return selected;
  }

  /**
   * Ajusta dinámicamente la dificultad basada en el rendimiento
   * @param {number} playerRating - Rating del jugador
   * @param {Array} gameHistory - Historial de la partida
   * @returns {number} Nuevo nivel de dificultad sugerido
   */
  adaptDifficulty(playerRating, gameHistory) {
    let suggestedLevel = this.difficulty;
    
    // Ajustar basado en el rating del jugador
    for (const [level, config] of Object.entries(this.difficultyLevels)) {
      if (playerRating >= config.rating) {
        suggestedLevel = Math.max(suggestedLevel, parseInt(level));
      }
    }
    
    // Ajustar basado en el rendimiento reciente
    if (gameHistory.length > 0) {
      const recentPerformance = this.analyzeRecentPerformance(gameHistory);
      
      if (recentPerformance.playerWinRate > 0.7) {
        suggestedLevel = Math.min(10, suggestedLevel + 1);
      } else if (recentPerformance.playerWinRate < 0.3) {
        suggestedLevel = Math.max(1, suggestedLevel - 1);
      }
    }
    
    return suggestedLevel;
  }

  /**
   * Analiza el rendimiento reciente del jugador
   * @param {Array} gameHistory - Historial de partidas
   * @returns {Object} Análisis de rendimiento
   */
  analyzeRecentPerformance(gameHistory) {
    const recentGames = gameHistory.slice(-10); // Últimas 10 partidas
    let wins = 0;
    let totalMoves = 0;
    let accurateMovesSum = 0;
    
    for (const game of recentGames) {
      if (game.result === 'win') wins++;
      totalMoves += game.moves?.length || 0;
      accurateMovesSum += game.accuracy || 0;
    }
    
    return {
      playerWinRate: wins / recentGames.length,
      averageAccuracy: accurateMovesSum / recentGames.length,
      averageGameLength: totalMoves / recentGames.length
    };
  }

  /**
   * Proporciona análisis de la partida
   * @param {Array} moves - Movimientos de la partida
   * @param {Object} options - Opciones de análisis
   * @returns {Promise<Object>} Análisis completo
   */
  async analyzeGame(moves, options = {}) {
    const analysis = {
      moves: [],
      evaluation: [],
      blunders: [],
      mistakes: [],
      inaccuracies: [],
      bestMoves: [],
      openingAnalysis: null,
      endgameAnalysis: null
    };
    
    this.engine.reset();
    let previousEval = 0;
    
    for (let i = 0; i < moves.length; i++) {
      const move = moves[i];
      
      // Obtener mejores movimientos antes de hacer el movimiento
      const bestMoves = await this.generateCandidates({ depth: 8, multiPV: 3 });
      
      // Hacer el movimiento
      const result = this.engine.move(move);
      if (!result) continue;
      
      // Evaluar la posición resultante
      const currentEval = await this.evaluatePosition({ depth: 8 });
      const evalChange = currentEval.score - previousEval;
      
      // Categorizar el movimiento
      const category = this.categorizeMove(evalChange, bestMoves, result.san);
      
      analysis.moves.push({
        moveNumber: Math.ceil((i + 1) / 2),
        color: result.color,
        move: result.san,
        evaluation: currentEval.score,
        evaluationChange: evalChange,
        category: category,
        bestAlternatives: bestMoves.slice(0, 3)
      });
      
      // Registrar errores
      if (category === 'blunder') analysis.blunders.push(i + 1);
      else if (category === 'mistake') analysis.mistakes.push(i + 1);
      else if (category === 'inaccuracy') analysis.inaccuracies.push(i + 1);
      else if (category === 'best') analysis.bestMoves.push(i + 1);
      
      previousEval = currentEval.score;
    }
    
    return analysis;
  }

  /**
   * Categoriza un movimiento basado en su calidad
   * @param {number} evalChange - Cambio de evaluación
   * @param {Array} bestMoves - Mejores movimientos disponibles
   * @param {string} playedMove - Movimiento jugado
   * @returns {string} Categoría del movimiento
   */
  categorizeMove(evalChange, bestMoves, playedMove) {
    const wasBestMove = bestMoves[0] && bestMoves[0].move === playedMove;
    
    if (wasBestMove) return 'best';
    if (evalChange <= -300) return 'blunder';
    if (evalChange <= -100) return 'mistake';
    if (evalChange <= -50) return 'inaccuracy';
    if (evalChange >= 50) return 'good';
    return 'book';
  }

  /**
   * Calcula la confianza en el movimiento seleccionado
   * @param {Object} bestMove - Mejor movimiento
   * @param {Array} allCandidates - Todos los candidatos
   * @returns {number} Confianza (0-1)
   */
  calculateConfidence(bestMove, allCandidates) {
    if (allCandidates.length <= 1) return 1.0;
    
    const secondBest = allCandidates[1];
    const evalDifference = Math.abs(bestMove.evaluation - secondBest.evaluation);
    
    // Mayor diferencia = mayor confianza
    return Math.min(1.0, evalDifference / 200);
  }

  /**
   * Actualiza las estadísticas del motor
   * @param {number} timeSpent - Tiempo gastado en ms
   * @param {Object} selectedMove - Movimiento seleccionado
   * @param {Array} candidates - Todos los candidatos
   */
  updateStatistics(timeSpent, selectedMove, candidates) {
    this.statistics.movesCalculated++;
    this.statistics.timeSpent += timeSpent;
    this.statistics.averageDepth = 
      (this.statistics.averageDepth * (this.statistics.movesCalculated - 1) + selectedMove.depth) / 
      this.statistics.movesCalculated;
    
    // Actualizar accuracy basado en si eligió el mejor movimiento
    if (candidates[0] && candidates[0].move === selectedMove.move) {
      this.statistics.bestMoves++;
    }
    
    this.statistics.accuracy = this.statistics.bestMoves / this.statistics.movesCalculated;
  }

  // Métodos auxiliares
  evaluateMaterial() {
    const pieceValues = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
    let materialBalance = 0;
    
    const board = this.engine.board();
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board[row][col];
        if (piece) {
          const value = pieceValues[piece.type] || 0;
          materialBalance += piece.color === 'w' ? value : -value;
        }
      }
    }
    
    return materialBalance;
  }

  evaluatePositional() {
    // Evaluación posicional simplificada
    let score = 0;
    
    // Control del centro
    score += this.evaluateCenterControl() * 0.5;
    
    // Desarrollo
    score += this.evaluateDevelopment() * 0.3;
    
    return score;
  }

  evaluateKingSafety() {
    let safety = 0;
    
    if (this.engine.inCheck()) {
      safety -= this.engine.turn() === 'w' ? 50 : -50;
    }
    
    return safety;
  }

  evaluateMobility() {
    const currentMoves = this.engine.moves().length;
    
    // Simular movilidad del oponente
    const currentFen = this.engine.fen();
    const opponentTurn = currentFen.replace(/ [wb] /, this.engine.turn() === 'w' ? ' b ' : ' w ');
    this.engine.load(opponentFen);
    const opponentMoves = this.engine.moves().length;
    this.engine.load(currentFen);
    
    return (currentMoves - opponentMoves) * 2;
  }

  evaluatePawnStructure() {
    // Evaluación simplificada de estructura de peones
    return 0;
  }

  evaluateCenterControl() {
    // Evaluación simplificada del control del centro
    return 0;
  }

  evaluateDevelopment() {
    // Evaluación simplificada del desarrollo
    return 0;
  }

  isAttackingMove(candidate) {
    return candidate.captured || candidate.move.includes('+') || candidate.to.match(/[1-2][7-8]/);
  }

  calculateRisk(candidate) {
    // Cálculo simplificado del riesgo
    let risk = 0;
    
    if (candidate.captured) risk -= 0.2;
    if (candidate.move.includes('+')) risk += 0.3;
    if (candidate.piece === 'q') risk += 0.4;
    
    return Math.max(0, Math.min(1, risk + 0.5));
  }
}

module.exports = StockfishController;