const { Chess } = require('chess.js');
const BaseAI = require('./BaseAI');

/**
 * IA: Regulus - Valida reglas y asegura jugadas legales
 * Especialista en validación de movimientos y aplicación de reglas
 */
class Regulus extends BaseAI {
  constructor(difficulty = 7) {
    super(difficulty);
    this.name = 'Regulus';
    this.description = 'Especialista en validación de reglas y movimientos legales. Asegura que todas las jugadas cumplan las reglas del ajedrez.';
    this.style = 'rule-enforcer';
  }

  /**
   * Valida si un movimiento es legal
   * @param {string} move - Movimiento en notación algebraica
   * @param {string} fen - Posición actual del tablero
   * @returns {Object} Resultado de la validación
   */
  validateMove(move, fen = null) {
    try {
      if (fen) {
        this.engine.load(fen);
      }
      
      const result = this.engine.move(move);
      if (result) {
        // Deshacer el movimiento para mantener el estado
        this.engine.undo();
        return {
          valid: true,
          move: result,
          explanation: this.getMoveExplanation(result)
        };
      }
      
      return {
        valid: false,
        error: 'Movimiento ilegal',
        explanation: 'El movimiento no cumple las reglas del ajedrez'
      };
    } catch (error) {
      return {
        valid: false,
        error: error.message,
        explanation: 'Error en la validación del movimiento'
      };
    }
  }

  /**
   * Obtiene todos los movimientos legales para la posición actual
   * @returns {Array} Lista de movimientos legales con explicaciones
   */
  getLegalMoves() {
    const moves = this.engine.moves({ verbose: true });
    return moves.map(move => ({
      move: move.san,
      from: move.from,
      to: move.to,
      piece: move.piece,
      captured: move.captured || null,
      explanation: this.getMoveExplanation(move)
    }));
  }

  /**
   * Verifica si hay jaque, jaque mate o tablas
   * @returns {Object} Estado del juego
   */
  getGameState() {
    return {
      inCheck: this.engine.inCheck(),
      inCheckmate: this.engine.isCheckmate(),
      inStalemate: this.engine.isStalemate(),
      inDraw: this.engine.isDraw(),
      isThreefoldRepetition: this.engine.isThreefoldRepetition(),
      isInsufficientMaterial: this.engine.isInsufficientMaterial(),
      turn: this.engine.turn(),
      moveNumber: this.engine.moveNumber(),
      fen: this.engine.fen()
    };
  }

  /**
   * Genera una explicación detallada de un movimiento
   * @param {Object} move - Objeto de movimiento de chess.js
   * @returns {string} Explicación del movimiento
   */
  getMoveExplanation(move) {
    let explanation = `${move.piece.toUpperCase()} de ${move.from} a ${move.to}`;
    
    if (move.captured) {
      explanation += ` capturando ${move.captured.toUpperCase()}`;
    }
    
    if (move.flags.includes('c')) {
      explanation += ' (enroque)';
    }
    
    if (move.flags.includes('e')) {
      explanation += ' (captura al paso)';
    }
    
    if (move.flags.includes('p')) {
      explanation += ` promocionando a ${move.promotion?.toUpperCase() || 'DAMA'}`;
    }
    
    if (move.san.includes('+')) {
      explanation += ' - Da jaque';
    }
    
    if (move.san.includes('#')) {
      explanation += ' - ¡Jaque mate!';
    }
    
    return explanation;
  }

  /**
   * Sugiere movimientos seguros (que no dejan al rey en jaque)
   * @returns {Array} Lista de movimientos seguros
   */
  getSafeMoves() {
    const legalMoves = this.getLegalMoves();
    const safeMoves = [];
    
    for (const moveData of legalMoves) {
      // Hacer el movimiento temporalmente
      const move = this.engine.move(moveData.move);
      if (move) {
        // Verificar si no deja al rey en jaque
        if (!this.engine.inCheck()) {
          safeMoves.push({
            ...moveData,
            safety: 'safe'
          });
        }
        // Deshacer el movimiento
        this.engine.undo();
      }
    }
    
    return safeMoves;
  }

  /**
   * Obtiene el mejor movimiento basado en reglas sólidas
   * @returns {Object} Mejor movimiento validado
   */
  getMove() {
    const legalMoves = this.getLegalMoves();
    if (legalMoves.length === 0) return null;
    
    // Priorizar movimientos que den jaque mate
    const checkmateMoves = legalMoves.filter(m => m.move.includes('#'));
    if (checkmateMoves.length > 0) {
      return {
        move: checkmateMoves[0].move,
        evaluation: 1000,
        explanation: 'Movimiento de jaque mate encontrado',
        type: 'checkmate'
      };
    }
    
    // Priorizar capturas seguras
    const safeMoves = this.getSafeMoves();
    const captures = safeMoves.filter(m => m.captured);
    if (captures.length > 0) {
      const bestCapture = captures.sort((a, b) => {
        const pieceValues = { p: 1, n: 3, b: 3, r: 5, q: 9 };
        return (pieceValues[b.captured] || 0) - (pieceValues[a.captured] || 0);
      })[0];
      
      return {
        move: bestCapture.move,
        evaluation: this.evaluate(),
        explanation: bestCapture.explanation,
        type: 'capture'
      };
    }
    
    // Seleccionar un movimiento seguro aleatorio
    const safeMove = safeMoves[Math.floor(Math.random() * safeMoves.length)];
    return {
      move: safeMove.move,
      evaluation: this.evaluate(),
      explanation: safeMove.explanation,
      type: 'safe'
    };
  }
}

module.exports = Regulus;