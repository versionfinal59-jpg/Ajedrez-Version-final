const BaseAI = require('./BaseAI');

/**
 * IA: Stratego - Sugiere movimientos estratégicos básicos
 * Especialista en principios estratégicos fundamentales
 */
class Stratego extends BaseAI {
  constructor(difficulty = 6) {
    super(difficulty);
    this.name = 'Stratego';
    this.description = 'Especialista en estrategia básica. Sugiere movimientos basados en principios estratégicos fundamentales.';
    this.style = 'strategic';
    
    // Valores posicionales para las piezas
    this.positionValues = {
      pawn: [
        [0,  0,  0,  0,  0,  0,  0,  0],
        [50, 50, 50, 50, 50, 50, 50, 50],
        [10, 10, 20, 30, 30, 20, 10, 10],
        [5,  5, 10, 25, 25, 10,  5,  5],
        [0,  0,  0, 20, 20,  0,  0,  0],
        [5, -5,-10,  0,  0,-10, -5,  5],
        [5, 10, 10,-20,-20, 10, 10,  5],
        [0,  0,  0,  0,  0,  0,  0,  0]
      ],
      knight: [
        [-50,-40,-30,-30,-30,-30,-40,-50],
        [-40,-20,  0,  0,  0,  0,-20,-40],
        [-30,  0, 10, 15, 15, 10,  0,-30],
        [-30,  5, 15, 20, 20, 15,  5,-30],
        [-30,  0, 15, 20, 20, 15,  0,-30],
        [-30,  5, 10, 15, 15, 10,  5,-30],
        [-40,-20,  0,  5,  5,  0,-20,-40],
        [-50,-40,-30,-30,-30,-30,-40,-50]
      ],
      bishop: [
        [-20,-10,-10,-10,-10,-10,-10,-20],
        [-10,  0,  0,  0,  0,  0,  0,-10],
        [-10,  0,  5, 10, 10,  5,  0,-10],
        [-10,  5,  5, 10, 10,  5,  5,-10],
        [-10,  0, 10, 10, 10, 10,  0,-10],
        [-10, 10, 10, 10, 10, 10, 10,-10],
        [-10,  5,  0,  0,  0,  0,  5,-10],
        [-20,-10,-10,-10,-10,-10,-10,-20]
      ]
    };
  }

  /**
   * Evalúa la posición basada en principios estratégicos
   * @returns {number} Evaluación estratégica
   */
  strategicEvaluation() {
    let score = 0;
    
    // Evaluación básica de material
    score += this.evaluate();
    
    // Evaluación de desarrollo
    score += this.evaluateDevelopment();
    
    // Control del centro
    score += this.evaluateCenterControl();
    
    // Seguridad del rey
    score += this.evaluateKingSafety();
    
    // Estructura de peones
    score += this.evaluatePawnStructure();
    
    return score;
  }

  /**
   * Evalúa el desarrollo de las piezas
   * @returns {number} Puntuación de desarrollo
   */
  evaluateDevelopment() {
    let score = 0;
    const board = this.engine.board();
    
    // Penalizar piezas no desarrolladas en las filas iniciales
    for (let file = 0; file < 8; file++) {
      // Piezas blancas
      const whitePiece = board[0][file];
      if (whitePiece && whitePiece.color === 'w' && 
          (whitePiece.type === 'n' || whitePiece.type === 'b')) {
        score -= 10; // Penalizar piezas menores no desarrolladas
      }
      
      // Piezas negras
      const blackPiece = board[7][file];
      if (blackPiece && blackPiece.color === 'b' && 
          (blackPiece.type === 'n' || blackPiece.type === 'b')) {
        score += 10;
      }
    }
    
    return score;
  }

  /**
   * Evalúa el control del centro
   * @returns {number} Puntuación de control central
   */
  evaluateCenterControl() {
    let score = 0;
    const centerSquares = [[3, 3], [3, 4], [4, 3], [4, 4]];
    
    for (const [row, col] of centerSquares) {
      const attacks = this.engine.attackedBy('w', this.squareToAlgebraic(row, col));
      const blackAttacks = this.engine.attackedBy('b', this.squareToAlgebraic(row, col));
      
      score += attacks.length - blackAttacks.length;
    }
    
    return score * 2;
  }

  /**
   * Evalúa la seguridad del rey
   * @returns {number} Puntuación de seguridad
   */
  evaluateKingSafety() {
    let score = 0;
    
    if (this.engine.inCheck()) {
      score -= 50; // Penalizar estar en jaque
    }
    
    // Verificar enroque
    if (this.engine.isGameOver() === false) {
      const castlingRights = this.engine.getCastlingRights('w');
      if (castlingRights.k || castlingRights.q) {
        score += 10; // Bonus por mantener derecho de enroque
      }
    }
    
    return score;
  }

  /**
   * Evalúa la estructura de peones
   * @returns {number} Puntuación de estructura
   */
  evaluatePawnStructure() {
    let score = 0;
    const board = this.engine.board();
    
    // Contar peones por columna
    const pawnFiles = { w: {}, b: {} };
    
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board[row][col];
        if (piece && piece.type === 'p') {
          if (!pawnFiles[piece.color][col]) {
            pawnFiles[piece.color][col] = 0;
          }
          pawnFiles[piece.color][col]++;
        }
      }
    }
    
    // Penalizar peones doblados
    for (const color of ['w', 'b']) {
      for (const file in pawnFiles[color]) {
        if (pawnFiles[color][file] > 1) {
          const penalty = (pawnFiles[color][file] - 1) * 10;
          score += color === 'w' ? -penalty : penalty;
        }
      }
    }
    
    return score;
  }

  /**
   * Convierte coordenadas de tablero a notación algebraica
   * @param {number} row - Fila (0-7)
   * @param {number} col - Columna (0-7)
   * @returns {string} Notación algebraica
   */
  squareToAlgebraic(row, col) {
    const files = 'abcdefgh';
    const ranks = '87654321';
    return files[col] + ranks[row];
  }

  /**
   * Sugiere movimientos estratégicos
   * @returns {Object} Mejor movimiento estratégico
   */
  getMove() {
    const moves = this.engine.moves({ verbose: true });
    if (moves.length === 0) return null;

    let bestMove = null;
    let bestScore = -Infinity;
    const currentTurn = this.engine.turn();

    for (const move of moves) {
      // Hacer el movimiento temporalmente
      this.engine.move(move);
      
      // Evaluar la posición resultante
      let score = this.strategicEvaluation();
      
      // Ajustar puntuación según el turno
      if (currentTurn === 'b') {
        score = -score;
      }
      
      // Bonus por movimientos estratégicos específicos
      if (this.isCenterMove(move)) {
        score += 15;
      }
      
      if (this.isDevelopmentMove(move)) {
        score += 10;
      }
      
      if (move.captured) {
        const pieceValues = { p: 1, n: 3, b: 3, r: 5, q: 9 };
        score += (pieceValues[move.captured] || 0) * 10;
      }
      
      // Deshacer el movimiento
      this.engine.undo();
      
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    return {
      move: bestMove.san,
      evaluation: bestScore,
      explanation: this.getStrategicExplanation(bestMove),
      type: 'strategic'
    };
  }

  /**
   * Verifica si un movimiento controla el centro
   * @param {Object} move - Movimiento a evaluar
   * @returns {boolean} True si controla el centro
   */
  isCenterMove(move) {
    const centerSquares = ['d4', 'd5', 'e4', 'e5'];
    const extendedCenter = ['c3', 'c4', 'c5', 'c6', 'd3', 'd6', 'e3', 'e6', 'f3', 'f4', 'f5', 'f6'];
    
    return centerSquares.includes(move.to) || extendedCenter.includes(move.to);
  }

  /**
   * Verifica si un movimiento es de desarrollo
   * @param {Object} move - Movimiento a evaluar
   * @returns {boolean} True si es movimiento de desarrollo
   */
  isDevelopmentMove(move) {
    const backRanks = ['1', '8'];
    const developmentRanks = ['2', '3', '6', '7'];
    
    return backRanks.includes(move.from[1]) && 
           developmentRanks.includes(move.to[1]) &&
           (move.piece === 'n' || move.piece === 'b');
  }

  /**
   * Genera explicación estratégica del movimiento
   * @param {Object} move - Movimiento a explicar
   * @returns {string} Explicación estratégica
   */
  getStrategicExplanation(move) {
    let explanation = `${move.piece.toUpperCase()} de ${move.from} a ${move.to}`;
    
    if (this.isCenterMove(move)) {
      explanation += ' - Controla el centro';
    }
    
    if (this.isDevelopmentMove(move)) {
      explanation += ' - Desarrolla pieza';
    }
    
    if (move.captured) {
      explanation += ` - Captura ${move.captured.toUpperCase()}`;
    }
    
    if (move.san.includes('+')) {
      explanation += ' - Da jaque';
    }
    
    explanation += '. Movimiento estratégicamente sólido.';
    
    return explanation;
  }
}

module.exports = Stratego;