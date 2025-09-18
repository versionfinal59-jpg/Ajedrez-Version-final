/**
 * Servicio para validación de movimientos de ajedrez y lógica del juego
 */

const Chess = require('chess.js');
const logger = require('../utils/logger');

class ChessService {
  /**
   * Crea una nueva instancia del juego de ajedrez
   * @param {string} fen - Posición inicial en notación FEN (opcional)
   * @returns {Object} - Instancia del juego
   */
  createGame(fen = 'start') {
    try {
      return new Chess(fen === 'start' ? undefined : fen);
    } catch (error) {
      logger.error('Error al crear juego de ajedrez:', error);
      throw new Error('Posición FEN inválida');
    }
  }

  /**
   * Valida y ejecuta un movimiento
   * @param {string} fen - Posición actual en notación FEN
   * @param {Object} move - Movimiento en formato {from, to, promotion}
   * @returns {Object} - Resultado del movimiento
   */
  validateMove(fen, move) {
    try {
      const chess = this.createGame(fen);
      
      // Validar movimiento
      const moveResult = chess.move(move);
      
      if (!moveResult) {
        return {
          valid: false,
          message: 'Movimiento inválido'
        };
      }
      
      // Preparar resultado
      return {
        valid: true,
        move: moveResult,
        fen: chess.fen(),
        pgn: chess.pgn(),
        turn: chess.turn(),
        inCheck: chess.inCheck(),
        isCheckmate: chess.isCheckmate(),
        isDraw: chess.isDraw(),
        isStalemate: chess.isStalemate(),
        isThreefoldRepetition: chess.isThreefoldRepetition(),
        isInsufficientMaterial: chess.isInsufficientMaterial(),
        isGameOver: chess.isGameOver(),
        history: chess.history({ verbose: true })
      };
    } catch (error) {
      logger.error('Error al validar movimiento:', error);
      return {
        valid: false,
        message: 'Error al validar movimiento'
      };
    }
  }

  /**
   * Obtiene los movimientos legales para una posición
   * @param {string} fen - Posición en notación FEN
   * @param {string} square - Casilla de origen (opcional)
   * @returns {Array} - Lista de movimientos legales
   */
  getLegalMoves(fen, square = null) {
    try {
      const chess = this.createGame(fen);
      
      if (square) {
        return chess.moves({ square, verbose: true });
      } else {
        return chess.moves({ verbose: true });
      }
    } catch (error) {
      logger.error('Error al obtener movimientos legales:', error);
      return [];
    }
  }

  /**
   * Evalúa una posición usando un motor básico
   * @param {string} fen - Posición en notación FEN
   * @returns {Object} - Evaluación de la posición
   */
  evaluatePosition(fen) {
    try {
      const chess = this.createGame(fen);
      
      // Evaluación básica: material + movilidad
      const whiteMaterial = this.countMaterial(chess, 'w');
      const blackMaterial = this.countMaterial(chess, 'b');
      
      const whiteMobility = chess.moves().length;
      chess.load(fen);
      chess.turn = 'b';
      const blackMobility = chess.moves().length;
      
      const materialScore = whiteMaterial - blackMaterial;
      const mobilityScore = (whiteMobility - blackMobility) * 0.1;
      
      const totalScore = materialScore + mobilityScore;
      
      return {
        score: totalScore,
        material: materialScore,
        mobility: mobilityScore,
        advantage: totalScore > 0 ? 'white' : totalScore < 0 ? 'black' : 'equal'
      };
    } catch (error) {
      logger.error('Error al evaluar posición:', error);
      return {
        score: 0,
        advantage: 'unknown',
        error: 'Error al evaluar posición'
      };
    }
  }

  /**
   * Cuenta el material para un color
   * @param {Object} chess - Instancia del juego
   * @param {string} color - Color ('w' o 'b')
   * @returns {number} - Valor del material
   */
  countMaterial(chess, color) {
    const pieceValues = {
      p: 1,    // Peón
      n: 3,    // Caballo
      b: 3.25, // Alfil
      r: 5,    // Torre
      q: 9,    // Dama
      k: 0     // Rey (no se cuenta para material)
    };
    
    let material = 0;
    const board = chess.board();
    
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        const piece = board[i][j];
        if (piece && piece.color === color) {
          material += pieceValues[piece.type];
        }
      }
    }
    
    return material;
  }

  /**
   * Genera un puzzle de entrenamiento
   * @param {string} difficulty - Dificultad ('easy', 'medium', 'hard')
   * @returns {Object} - Puzzle generado
   */
  generatePuzzle(difficulty = 'medium') {
    // En una implementación real, se usaría una base de datos de puzzles
    // Aquí simplemente devolvemos un puzzle predefinido según la dificultad
    
    const puzzles = {
      easy: {
        fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
        moves: ['d2d4'],
        objective: 'Desarrollar piezas y controlar el centro'
      },
      medium: {
        fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
        moves: ['f1g5'],
        objective: 'Atacar el caballo en f6'
      },
      hard: {
        fen: 'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 7',
        moves: ['c4f7'],
        objective: 'Sacrificio para exponer al rey enemigo'
      }
    };
    
    return puzzles[difficulty] || puzzles.medium;
  }

  /**
   * Verifica si un movimiento resuelve un puzzle
   * @param {string} fen - Posición del puzzle
   * @param {Object} move - Movimiento realizado
   * @param {Array} solutionMoves - Movimientos solución
   * @returns {boolean} - True si el movimiento es correcto
   */
  checkPuzzleSolution(fen, move, solutionMoves) {
    try {
      const chess = this.createGame(fen);
      const moveResult = chess.move(move);
      
      if (!moveResult) {
        return false;
      }
      
      // Verificar si el movimiento está entre las soluciones
      return solutionMoves.some(solution => {
        // Comparar en formato algebraico (e2e4) o en formato SAN (e4)
        return solution === moveResult.san || 
               solution === `${moveResult.from}${moveResult.to}${moveResult.promotion || ''}`;
      });
    } catch (error) {
      logger.error('Error al verificar solución de puzzle:', error);
      return false;
    }
  }
}

module.exports = new ChessService();