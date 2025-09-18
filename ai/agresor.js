const BaseAI = require('./BaseAI');
const { Chess } = require('chess.js');

/**
 * Agresor AI - Plays an aggressive, tactical game
 * Focuses on attacking the opponent's king and pieces, often sacrificing material for initiative
 */
class Agresor extends BaseAI {
  constructor(difficulty = 7) {
    super(difficulty);
    this.name = 'Agresor';
    this.description = 'Juega de manera muy ofensiva, buscando ataques directos y sacrificios para ganar ventaja.';
    this.style = 'aggressive';
    this.riskFactor = 0.2 + (this.difficulty * 0.05); // 0.25 to 0.7
  }

  /**
   * Get the best move using an aggressive strategy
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

    // Evaluate all moves with aggressive preferences
    const evaluatedMoves = moves.map(move => ({
      move,
      score: this.evaluateMove(move)
    }));

    // Sort by score (descending)
    evaluatedMoves.sort((a, b) => b.score - a.score);

    // Select a move, with some randomness based on difficulty
    const topMoves = evaluatedMoves.slice(0, Math.max(3, Math.floor(moves.length * 0.3)));
    const selectedMove = this.selectWithRandomness(topMoves, 0.7);

    return {
      move: selectedMove.move.san,
      evaluation: selectedMove.score,
      explanation: this.getMoveExplanation(selectedMove.move)
    };
  }

  /**
   * Evaluate a move based on aggressive criteria
   * @param {Object} move - The move to evaluate
   * @returns {number} The move's score
   */
  evaluateMove(move) {
    let score = 0;
    const board = this.engine.board();
    
    // Make the move on a temporary board
    const tempGame = new Chess(this.engine.fen());
    tempGame.move(move);
    
    // Material considerations
    if (move.captured) {
      const pieceValues = { p: 1, n: 3, b: 3, r: 5, q: 9 };
      score += (pieceValues[move.captured] || 0) * 1.5; // Aggressive bonus for captures
    }
    
    // Check for checks
    if (tempGame.in_check()) {
      score += 0.5;
      
      // Check for discovered checks
      if (this.isDiscoveredCheck(move)) {
        score += 1.0;
      }
    }
    
    // King safety (opponent's)
    const opponentKingSquare = this.findKingSquare(tempGame, tempGame.turn() === 'w' ? 'b' : 'w');
    const kingSafety = this.evaluateKingSafety(tempGame, opponentKingSquare);
    score += kingSafety * 0.5;
    
    // Piece activity
    score += this.evaluatePieceActivity(tempGame, move);
    
    // Pawn structure (weakened opponent's pawn structure is good)
    score += this.evaluatePawnStructure(tempGame) * -1; // Negative because we want to damage opponent's structure
    
    // Development in the opening
    if (this.engine.history().length < 15) {
      // Bonus for developing pieces and controlling center
      const centerSquares = ['e4', 'd4', 'e5', 'd5'];
      if (centerSquares.includes(move.to)) {
        score += 0.3;
      }
      
      // Penalty for moving the same piece multiple times in the opening
      const pieceMoves = this.engine.history().filter(m => m.includes(move.piece));
      if (pieceMoves.length > 1) {
        score -= 0.2;
      }
    }
    
    // King attack
    const attackerCount = this.countAttackers(tempGame, opponentKingSquare, tempGame.turn());
    score += attackerCount * 0.3;
    
    // Tactical motifs
    if (this.isFork(tempGame, move)) {
      score += 1.0;
    }
    
    if (this.isPin(tempGame, move)) {
      score += 0.7;
    }
    
    if (this.isSkewer(tempGame, move)) {
      score += 0.8;
    }
    
    // Randomness based on difficulty
    const randomFactor = 0.9 + (Math.random() * 0.2 * this.riskFactor);
    
    return score * randomFactor;
  }
  
  /**
   * Check if a move results in a discovered check
   */
  isDiscoveredCheck(move) {
    // Implementation would check if moving this piece uncovers a check
    // This is a simplified version
    const tempGame = new Chess(this.engine.fen());
    tempGame.move(move);
    return tempGame.in_check();
  }
  
  /**
   * Evaluate king safety based on pawn shield and piece attacks
   */
  evaluateKingSafety(game, kingSquare) {
    // Simplified king safety evaluation
    let safety = 0;
    const [file, rank] = kingSquare.split('');
    const kingFile = file.charCodeAt(0) - 'a'.charCodeAt(0);
    const kingRank = parseInt(rank) - 1;
    
    // Check pawn shield
    const pawnShield = this.evaluatePawnShield(game, kingFile, kingRank, game.turn() === 'w' ? -1 : 1);
    safety += pawnShield * 0.3;
    
    // Check open files near king
    const openFiles = this.countOpenFilesNearKing(game, kingFile);
    safety -= openFiles * 0.2;
    
    return safety;
  }
  
  /**
   * Count the number of attackers on a square
   */
  countAttackers(game, square, color) {
    const attackers = game.attackers(square, color);
    return attackers.length;
  }
  
  /**
   * Get a human-readable explanation for a move
   */
  getMoveExplanation(move) {
    const explanations = [
      `Ataque agresivo con ${move.piece} a ${move.to}`,
      `Presionando en ${move.to} con ${move.piece}`,
      `Iniciativa en el flanco ${move.to.charCodeAt(0) < 'e'.charCodeAt(0) ? 'de dama' : 'de rey'}`,
      `Ataque directo con ${move.piece}`,
      `Ganando espacio en ${move.to}`
    ];
    
    if (move.captured) {
      explanations.push(`Captura agresiva del ${move.captured} en ${move.to}`);
    }
    
    if (move.san.includes('+')) {
      explanations.push('¡Jaque! Manteniendo la presión sobre el rey enemigo.');
    }
    
    return explanations[Math.floor(Math.random() * explanations.length)];
  }
}

module.exports = Agresor;
