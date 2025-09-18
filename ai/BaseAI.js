const { Chess } = require('chess.js');

/**
 * Base class for all AI players
 */
class BaseAI {
  constructor(difficulty = 5) {
    this.difficulty = Math.max(1, Math.min(10, difficulty)); // Ensure difficulty is between 1-10
    this.engine = new Chess();
    this.name = 'BaseAI';
    this.description = 'Base AI player with no specific behavior';
    this.style = 'balanced';
  }

  /**
   * Initialize the AI with the current game state
   * @param {string} fen - The FEN string representing the current game state
   */
  initialize(fen) {
    this.engine.load(fen);
  }

  /**
   * Get the best move based on the AI's strategy
   * @returns {Object} An object containing the move and optional metadata
   */
  getMove() {
    // This is a placeholder - each AI will implement its own strategy
    const moves = this.engine.moves();
    if (moves.length === 0) return null;
    
    // Default behavior: return a random move
    const randomIndex = Math.floor(Math.random() * moves.length);
    return {
      move: moves[randomIndex],
      evaluation: 0,
      depth: 0,
      nodes: 0,
      time: 0
    };
  }

  /**
   * Evaluate the current board position
   * @returns {number} A numerical evaluation of the position (positive is good for white, negative for black)
   */
  evaluate() {
    // Simple material evaluation
    const pieceValues = {
      p: -1, n: -3, b: -3, r: -5, q: -9, k: 0,
      P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0
    };

    let score = 0;
    const board = this.engine.board();
    
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        const piece = board[i][j];
        if (piece) {
          score += pieceValues[piece.type] * (piece.color === 'w' ? 1 : -1);
        }
      }
    }

    return this.engine.turn() === 'w' ? score : -score;
  }

  /**
   * Get a random move from the list of legal moves
   * @returns {string} A random move in SAN format
   */
  getRandomMove() {
    const moves = this.engine.moves();
    return moves[Math.floor(Math.random() * moves.length)];
  }

  /**
   * Get the best capture move
   * @returns {Object|null} The best capture move or null if no captures available
   */
  getBestCapture() {
    const moves = this.engine.moves({ verbose: true });
    const captures = moves.filter(move => 'captured' in move);
    
    if (captures.length === 0) return null;
    
    // Sort captures by captured piece value (highest first)
    const pieceValues = { p: 1, n: 3, b: 3, r: 5, q: 9 };
    captures.sort((a, b) => {
      const valA = pieceValues[b.captured] || 0;
      const valB = pieceValues[a.captured] || 0;
      return valA - valB;
    });

    return captures[0];
  }

  /**
   * Get a string representation of the AI's style and difficulty
   * @returns {string} A description of the AI
   */
  toString() {
    return `${this.name} (${this.style}, Difficulty: ${this.difficulty}/10)`;
  }
}

module.exports = BaseAI;
