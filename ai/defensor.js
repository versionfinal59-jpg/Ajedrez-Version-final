const BaseAI = require('./BaseAI');
const { Chess } = require('chess.js');

/**
 * Defensor AI - Plays a solid, defensive game
 * Focuses on piece safety, solid pawn structures, and defensive resources
 */
class Defensor extends BaseAI {
  constructor(difficulty = 6) {
    super(difficulty);
    this.name = 'Defensor';
    this.description = 'Se enfoca en proteger sus piezas y mantener una posición sólida, priorizando la seguridad sobre el ataque.';
    this.style = 'defensive';
    this.defensiveFactor = 0.3 + (this.difficulty * 0.05); // 0.35 to 0.8
  }

  /**
   * Get the best move using a defensive strategy
   * @returns {Object} Move information
   */
  getMove() {
    const moves = this.engine.moves({ verbose: true });
    if (moves.length === 0) return null;

    // Check for immediate wins or forced mates
    const winningMoves = this.findWinningMoves(moves);
    if (winningMoves.length > 0) {
      return this.selectBestWinningMove(winningMoves);
    }

    // Evaluate all moves with defensive preferences
    const evaluatedMoves = moves.map(move => ({
      move,
      score: this.evaluateMove(move)
    }));

    // Sort by score (descending)
    evaluatedMoves.sort((a, b) => b.score - a.score);

    // Select a move, with some randomness based on difficulty
    const topMoves = evaluatedMoves.slice(0, Math.max(3, Math.floor(moves.length * 0.4)));
    const selectedMove = this.selectWithRandomness(topMoves, 0.8); // Higher consistency for defensive play

    return {
      move: selectedMove.move.san,
      evaluation: selectedMove.score,
      explanation: this.getMoveExplanation(selectedMove.move)
    };
  }

  /**
   * Evaluate a move based on defensive criteria
   * @param {Object} move - The move to evaluate
   * @returns {number} The move's score
   */
  evaluateMove(move) {
    let score = 0;
    const board = this.engine.board();
    
    // Make the move on a temporary board
    const tempGame = new Chess(this.engine.fen());
    tempGame.move(move);
    
    // Material considerations (defensive bonus for keeping material)
    if (move.captured) {
      const pieceValues = { p: 1, n: 3, b: 3, r: 5, q: 9 };
      score += (pieceValues[move.captured] || 0) * 1.2; // Slight bonus for captures
    }
    
    // King safety (our king)
    const ourKingSquare = this.findKingSquare(tempGame, tempGame.turn() === 'w' ? 'b' : 'w');
    const kingSafety = this.evaluateKingSafety(tempGame, ourKingSquare);
    score += kingSafety * 0.8; // Higher weight for king safety
    
    // Piece safety
    const pieceSafety = this.evaluatePieceSafety(tempGame);
    score += pieceSafety * 0.6;
    
    // Pawn structure (stronger pawns are good)
    const pawnStructure = this.evaluatePawnStructure(tempGame);
    score += pawnStructure * 0.5;
    
    // Control of the center (but not too aggressively)
    const centerControl = this.evaluateCenterControl(tempGame);
    score += centerControl * 0.4;
    
    // Development in the opening
    if (this.engine.history().length < 15) {
      // Bonus for developing pieces to safe squares
      const developmentBonus = this.evaluateDevelopment(tempGame, move);
      score += developmentBonus * 0.5;
    }
    
    // Avoid unnecessary piece moves in the opening
    if (this.engine.history().length < 10 && move.piece !== 'p' && move.piece !== 'k') {
      const pieceMoves = this.engine.history().filter(m => 
        m.includes(move.piece.toUpperCase()) || m.includes(move.piece.toLowerCase())
      );
      if (pieceMoves.length > 1) {
        score -= 0.3;
      }
    }
    
    // Penalize moving into attacked squares without sufficient defense
    const targetSquareSafety = this.evaluateSquareSafety(tempGame, move.to);
    score += targetSquareSafety * 0.7;
    
    // Bonus for developing the king's bishop and castling
    if ((move.piece === 'b' && (move.from === 'f1' || move.from === 'c1' || 
                                move.from === 'f8' || move.from === 'c8')) ||
        move.san === 'O-O' || move.san === 'O-O-O') {
      score += 0.4;
    }
    
    // Randomness based on difficulty (less randomness for defensive play)
    const randomFactor = 0.95 + (Math.random() * 0.1 * (1 - this.defensiveFactor));
    
    return score * randomFactor;
  }
  
  /**
   * Evaluate the safety of a square based on attacks and defenses
   */
  evaluateSquareSafety(game, square) {
    const color = game.turn() === 'w' ? 'b' : 'w'; // Opponent's color
    const defenders = game.attackers(square, color === 'w' ? 'b' : 'w');
    const attackers = game.attackers(square, color);
    
    // If no attackers, square is safe
    if (attackers.length === 0) return 1.0;
    
    // If no defenders, square is unsafe
    if (defenders.length === 0) return -1.0;
    
    // Compare attacker and defender values
    const attackerValues = attackers.map(sq => {
      const piece = game.get(sq);
      return this.getPieceValue(piece.type);
    });
    
    const defenderValues = defenders.map(sq => {
      const piece = game.get(sq);
      return this.getPieceValue(piece.type);
    });
    
    const maxAttackerValue = Math.max(...attackerValues);
    const maxDefenderValue = Math.max(...defenderValues);
    
    if (maxDefenderValue >= maxAttackerValue) {
      return 0.5; // Adequately defended
    } else {
      return -0.5; // Insufficient defense
    }
  }
  
  /**
   * Evaluate piece safety for all pieces
   */
  evaluatePieceSafety(game) {
    let totalSafety = 0;
    const color = game.turn();
    const pieces = [];
    
    // Find all pieces of current color
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        const square = String.fromCharCode(97 + j) + (8 - i);
        const piece = game.get(square);
        if (piece && piece.color === color) {
          pieces.push({ square, piece });
        }
      }
    }
    
    // Evaluate safety for each piece
    for (const { square, piece } of pieces) {
      const safety = this.evaluateSquareSafety(game, square);
      const pieceValue = this.getPieceValue(piece.type);
      totalSafety += safety * (pieceValue / 9); // Weight by piece value
    }
    
    return totalSafety / pieces.length; // Average safety score
  }
  
  /**
   * Get the value of a piece type
   */
  getPieceValue(type) {
    const values = {
      p: 1, n: 3, b: 3, r: 5, q: 9, k: 0
    };
    return values[type.toLowerCase()] || 0;
  }
  
  /**
   * Get a human-readable explanation for a move
   */
  getMoveExplanation(move) {
    const explanations = [
      `Movimiento sólido con ${move.piece} a ${move.to}`,
      `Refuerza la posición en ${move.to}`,
      `Desarrollando ${move.piece} de manera segura`,
      `Manteniendo la estructura de peones`,
      `Preparando el enroque`,
      `Protegiendo las piezas clave`,
      `Fortalecimiento de la posición`
    ];
    
    if (move.san === 'O-O' || move.san === 'O-O-O') {
      explanations.push('Enroque para mayor seguridad del rey');
    }
    
    if (move.captured) {
      explanations.push(`Captura segura del ${move.captured} en ${move.to}`);
    }
    
    if (move.san.includes('+')) {
      explanations.push('Jaque, forzando al oponente a movimientos defensivos');
    }
    
    return explanations[Math.floor(Math.random() * explanations.length)];
  }
}

module.exports = Defensor;
