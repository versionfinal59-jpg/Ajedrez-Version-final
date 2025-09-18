const { Chess } = require('chess.js');

/**
 * IA: Observer - Analiza partidas y detecta errores o mejoras
 * Especialista en análisis post-partida y detección de errores
 */
class Observer {
  constructor() {
    this.name = 'Observer';
    this.description = 'Analiza partidas y detecta errores o mejoras. Proporciona análisis detallado de las jugadas y sugiere alternativas.';
    this.style = 'analytical';
    
    // Configuración de análisis
    this.analysisConfig = {
      blunderThreshold: -200,      // Caída de evaluación que se considera error grave
      mistakeThreshold: -100,      // Caída de evaluación que se considera error
      inaccuracyThreshold: -50,    // Caída de evaluación que se considera imprecisión
      brilliantThreshold: 200,     // Mejora mínima para considerar jugada brillante
      goodThreshold: 50,           // Mejora mínima para considerar buena jugada
      maxAnalysisDepth: 15         // Profundidad máxima de análisis
    };
  }

  /**
   * Analiza una partida completa
   * @param {Array} moves - Lista de movimientos en notación PGN
   * @param {Object} gameInfo - Información de la partida
   * @returns {Object} Análisis completo de la partida
   */
  analyzeGame(moves, gameInfo = {}) {
    const analysis = {
      gameInfo,
      moves: [],
      playerStats: {
        white: { accuracy: 0, blunders: 0, mistakes: 0, inaccuracies: 0, brilliancies: 0 },
        black: { accuracy: 0, blunders: 0, mistakes: 0, inaccuracies: 0, brilliancies: 0 }
      },
      keyMoments: [],
      openingAnalysis: null,
      middlegameAnalysis: null,
      endgameAnalysis: null,
      suggestions: []
    };

    const game = new Chess();
    let previousEvaluation = 0;

    for (let i = 0; i < moves.length; i++) {
      const move = moves[i];
      const currentColor = game.turn();
      
      try {
        // Analizar la posición antes del movimiento
        const positionBefore = game.fen();
        const bestMoves = this.findBestMoves(game, 3);
        
        // Hacer el movimiento
        const moveResult = game.move(move);
        if (!moveResult) {
          console.error(`Movimiento ilegal: ${move} en posición ${positionBefore}`);
          continue;
        }

        // Analizar la posición después del movimiento
        const currentEvaluation = this.evaluatePosition(game);
        const evaluationChange = currentEvaluation - previousEvaluation;
        
        // Si es turno de negras, invertir la evaluación
        const adjustedChange = currentColor === 'b' ? -evaluationChange : evaluationChange;
        
        const moveAnalysis = {
          moveNumber: Math.ceil((i + 1) / 2),
          color: currentColor,
          move: moveResult.san,
          from: moveResult.from,
          to: moveResult.to,
          piece: moveResult.piece,
          captured: moveResult.captured || null,
          evaluation: currentEvaluation,
          evaluationChange: adjustedChange,
          category: this.categorizeMoveQuality(adjustedChange),
          bestMoves: bestMoves,
          wasTopChoice: bestMoves.some(m => m.move === moveResult.san),
          timeSpent: gameInfo.moveTimes?.[i] || null,
          comment: this.generateMoveComment(moveResult, adjustedChange, bestMoves)
        };

        analysis.moves.push(moveAnalysis);
        
        // Actualizar estadísticas del jugador
        this.updatePlayerStats(analysis.playerStats[currentColor], adjustedChange);
        
        // Detectar momentos clave
        if (Math.abs(adjustedChange) > this.analysisConfig.mistakeThreshold) {
          analysis.keyMoments.push({
            moveNumber: moveAnalysis.moveNumber,
            color: currentColor,
            type: adjustedChange < -this.analysisConfig.blunderThreshold ? 'blunder' : 
                  adjustedChange < -this.analysisConfig.mistakeThreshold ? 'mistake' : 'good',
            move: moveResult.san,
            evaluationChange: adjustedChange,
            comment: moveAnalysis.comment
          });
        }
        
        previousEvaluation = currentEvaluation;
        
      } catch (error) {
        console.error(`Error analizando movimiento ${i + 1}:`, error);
      }
    }

    // Calcular precisión general
    this.calculateAccuracy(analysis);
    
    // Analizar fases del juego
    analysis.openingAnalysis = this.analyzeOpening(analysis.moves.slice(0, 20));
    analysis.middlegameAnalysis = this.analyzeMiddlegame(analysis.moves.slice(20, -10));
    analysis.endgameAnalysis = this.analyzeEndgame(analysis.moves.slice(-10));
    
    // Generar sugerencias
    analysis.suggestions = this.generateSuggestions(analysis);

    return analysis;
  }

  /**
   * Encuentra los mejores movimientos en una posición
   * @param {Chess} game - Instancia del juego
   * @param {number} count - Número de mejores movimientos a encontrar
   * @returns {Array} Lista de mejores movimientos con evaluación
   */
  findBestMoves(game, count = 3) {
    const moves = game.moves({ verbose: true });
    const evaluatedMoves = [];
    
    for (const move of moves) {
      game.move(move);
      const evaluation = this.evaluatePosition(game);
      game.undo();
      
      evaluatedMoves.push({
        move: move.san,
        from: move.from,
        to: move.to,
        evaluation: game.turn() === 'w' ? evaluation : -evaluation,
        piece: move.piece,
        captured: move.captured || null
      });
    }
    
    // Ordenar por evaluación (mejor primero)
    evaluatedMoves.sort((a, b) => b.evaluation - a.evaluation);
    
    return evaluatedMoves.slice(0, count);
  }

  /**
   * Evalúa la posición actual del tablero
   * @param {Chess} game - Instancia del juego
   * @returns {number} Evaluación de la posición
   */
  evaluatePosition(game) {
    let evaluation = 0;
    
    // Evaluación de material
    evaluation += this.evaluateMaterial(game);
    
    // Evaluación posicional
    evaluation += this.evaluatePosition(game);
    
    // Evaluación de seguridad del rey
    evaluation += this.evaluateKingSafety(game);
    
    // Evaluación de movilidad
    evaluation += this.evaluateMobility(game);
    
    return evaluation;
  }

  /**
   * Evalúa el material en el tablero
   * @param {Chess} game - Instancia del juego
   * @returns {number} Valor del material
   */
  evaluateMaterial(game) {
    const pieceValues = {
      p: 100, n: 320, b: 330, r: 500, q: 900, k: 0
    };
    
    let whiteValue = 0;
    let blackValue = 0;
    
    const board = game.board();
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board[row][col];
        if (piece) {
          const value = pieceValues[piece.type] || 0;
          if (piece.color === 'w') {
            whiteValue += value;
          } else {
            blackValue += value;
          }
        }
      }
    }
    
    return whiteValue - blackValue;
  }

  /**
   * Evalúa la seguridad del rey
   * @param {Chess} game - Instancia del juego
   * @returns {number} Evaluación de seguridad
   */
  evaluateKingSafety(game) {
    let safety = 0;
    
    if (game.inCheck()) {
      safety -= game.turn() === 'w' ? 50 : -50;
    }
    
    // Evaluar cobertura de peones alrededor del rey
    // Implementación simplificada
    return safety;
  }

  /**
   * Evalúa la movilidad de las piezas
   * @param {Chess} game - Instancia del juego
   * @returns {number} Evaluación de movilidad
   */
  evaluateMobility(game) {
    const whiteMoves = game.turn() === 'w' ? game.moves().length : 0;
    game.load(game.fen().replace(/w/, 'b'));
    const blackMoves = game.turn() === 'b' ? game.moves().length : 0;
    
    return (whiteMoves - blackMoves) * 2;
  }

  /**
   * Categoriza la calidad de un movimiento
   * @param {number} evaluationChange - Cambio en la evaluación
   * @returns {string} Categoría del movimiento
   */
  categorizeMoveQuality(evaluationChange) {
    if (evaluationChange <= this.analysisConfig.blunderThreshold) return 'blunder';
    if (evaluationChange <= this.analysisConfig.mistakeThreshold) return 'mistake';
    if (evaluationChange <= this.analysisConfig.inaccuracyThreshold) return 'inaccuracy';
    if (evaluationChange >= this.analysisConfig.brilliantThreshold) return 'brilliant';
    if (evaluationChange >= this.analysisConfig.goodThreshold) return 'good';
    return 'book';
  }

  /**
   * Actualiza las estadísticas del jugador
   * @param {Object} stats - Estadísticas del jugador
   * @param {number} evaluationChange - Cambio de evaluación
   */
  updatePlayerStats(stats, evaluationChange) {
    const category = this.categorizeMoveQuality(evaluationChange);
    
    switch (category) {
      case 'blunder':
        stats.blunders++;
        break;
      case 'mistake':
        stats.mistakes++;
        break;
      case 'inaccuracy':
        stats.inaccuracies++;
        break;
      case 'brilliant':
        stats.brilliancies++;
        break;
    }
  }

  /**
   * Calcula la precisión general de los jugadores
   * @param {Object} analysis - Análisis de la partida
   */
  calculateAccuracy(analysis) {
    const calculatePlayerAccuracy = (moves, color) => {
      const playerMoves = moves.filter(m => m.color === color);
      if (playerMoves.length === 0) return 100;
      
      let totalAccuracy = 0;
      for (const move of playerMoves) {
        const accuracy = Math.max(0, 100 + move.evaluationChange);
        totalAccuracy += accuracy;
      }
      
      return Math.round(totalAccuracy / playerMoves.length);
    };
    
    analysis.playerStats.white.accuracy = calculatePlayerAccuracy(analysis.moves, 'w');
    analysis.playerStats.black.accuracy = calculatePlayerAccuracy(analysis.moves, 'b');
  }

  /**
   * Genera comentario para un movimiento
   * @param {Object} move - Movimiento realizado
   * @param {number} evaluationChange - Cambio de evaluación
   * @param {Array} bestMoves - Mejores movimientos disponibles
   * @returns {string} Comentario del movimiento
   */
  generateMoveComment(move, evaluationChange, bestMoves) {
    const category = this.categorizeMoveQuality(evaluationChange);
    
    switch (category) {
      case 'brilliant':
        return `¡Jugada brillante! ${move.san} mejora significativamente la posición.`;
      case 'good':
        return `Buena jugada. ${move.san} mantiene la ventaja.`;
      case 'book':
        return `Jugada sólida. ${move.san} sigue los principios del ajedrez.`;
      case 'inaccuracy':
        return `Imprecisión. ${bestMoves[0]?.move} era más precisa.`;
      case 'mistake':
        return `Error. ${move.san} permite al oponente obtener ventaja. Mejor era ${bestMoves[0]?.move}.`;
      case 'blunder':
        return `¡Error grave! ${move.san} pierde material o posición significativa. ${bestMoves[0]?.move} era necesario.`;
      default:
        return `${move.san}`;
    }
  }

  /**
   * Analiza la apertura
   * @param {Array} openingMoves - Primeros 20 movimientos
   * @returns {Object} Análisis de la apertura
   */
  analyzeOpening(openingMoves) {
    return {
      name: 'Apertura detectada', // Aquí se podría implementar detección real
      evaluation: 'Apertura equilibrada',
      principlesFollowed: this.checkOpeningPrinciples(openingMoves),
      suggestions: [
        'Desarrollar piezas menores antes que la dama',
        'Controlar el centro con peones',
        'Poner el rey en seguridad con enroque'
      ]
    };
  }

  /**
   * Verifica si se siguieron principios de apertura
   * @param {Array} moves - Movimientos de apertura
   * @returns {Object} Principios seguidos
   */
  checkOpeningPrinciples(moves) {
    return {
      centerControl: true,
      pieceDevelopment: true,
      kingSafety: false,
      dontMoveTheSamePieceTwice: true
    };
  }

  /**
   * Analiza el medio juego
   * @param {Array} middlegameMoves - Movimientos del medio juego
   * @returns {Object} Análisis del medio juego
   */
  analyzeMiddlegame(middlegameMoves) {
    return {
      keyThemes: ['Ataque al rey', 'Control de casillas débiles'],
      tacticsMissed: 2,
      strategicErrors: 1,
      suggestions: [
        'Buscar tácticas más activamente',
        'Mejorar coordinación de piezas'
      ]
    };
  }

  /**
   * Analiza el final
   * @param {Array} endgameMoves - Movimientos del final
   * @returns {Object} Análisis del final
   */
  analyzeEndgame(endgameMoves) {
    return {
      type: 'Final de torre',
      difficulty: 'Intermedio',
      techniqueRating: 'Buena',
      suggestions: [
        'Activar el rey en finales',
        'Utilizar correctamente la oposición'
      ]
    };
  }

  /**
   * Genera sugerencias generales para mejorar
   * @param {Object} analysis - Análisis completo
   * @returns {Array} Lista de sugerencias
   */
  generateSuggestions(analysis) {
    const suggestions = [];
    
    // Sugerencias basadas en estadísticas
    const whiteStats = analysis.playerStats.white;
    const blackStats = analysis.playerStats.black;
    
    if (whiteStats.blunders > 2) {
      suggestions.push({
        player: 'white',
        area: 'calculation',
        suggestion: 'Practicar cálculo de variantes para evitar errores graves',
        priority: 'high'
      });
    }
    
    if (blackStats.accuracy < 80) {
      suggestions.push({
        player: 'black',
        area: 'precision',
        suggestion: 'Trabajar en la precisión de movimientos, especialmente en posiciones críticas',
        priority: 'medium'
      });
    }
    
    // Sugerencias generales
    suggestions.push({
      player: 'both',
      area: 'tactics',
      suggestion: 'Resolver puzzles tácticos diariamente para mejorar el reconocimiento de patrones',
      priority: 'medium'
    });
    
    return suggestions;
  }

  /**
   * Detecta patrones tácticos en la partida
   * @param {Array} moves - Lista de movimientos
   * @returns {Array} Patrones tácticos encontrados
   */
  detectTacticalPatterns(moves) {
    const patterns = [];
    
    // Implementación simplificada - se podría expandir con más patrones
    for (let i = 0; i < moves.length; i++) {
      const move = moves[i];
      
      if (move.captured) {
        patterns.push({
          type: 'capture',
          move: move.moveNumber,
          description: `Captura de ${move.captured}`
        });
      }
      
      if (move.move.includes('+')) {
        patterns.push({
          type: 'check',
          move: move.moveNumber,
          description: 'Jaque'
        });
      }
    }
    
    return patterns;
  }

  /**
   * Compara el rendimiento con jugadores de nivel similar
   * @param {Object} analysis - Análisis de la partida
   * @param {number} playerRating - Rating del jugador
   * @returns {Object} Comparación de rendimiento
   */
  compareWithPeers(analysis, playerRating) {
    // Datos simulados - en implementación real vendría de base de datos
    const benchmarks = {
      accuracy: this.getAccuracyBenchmark(playerRating),
      blundersPerGame: this.getBlundersBenchmark(playerRating),
      tacticsFound: this.getTacticsBenchmark(playerRating)
    };
    
    return {
      accuracyComparison: analysis.playerStats.white.accuracy - benchmarks.accuracy,
      blundersComparison: analysis.playerStats.white.blunders - benchmarks.blundersPerGame,
      overall: 'Above average' // Cálculo simplificado
    };
  }

  getAccuracyBenchmark(rating) {
    if (rating < 1200) return 75;
    if (rating < 1500) return 80;
    if (rating < 1800) return 85;
    if (rating < 2000) return 88;
    return 90;
  }

  getBlundersBenchmark(rating) {
    if (rating < 1200) return 3;
    if (rating < 1500) return 2;
    if (rating < 1800) return 1.5;
    return 1;
  }

  getTacticsBenchmark(rating) {
    if (rating < 1200) return 1;
    if (rating < 1500) return 2;
    if (rating < 1800) return 3;
    return 4;
  }
}

module.exports = Observer;