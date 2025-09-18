const BaseAI = require('./BaseAI');
const { Chess } = require('chess.js');

/**
 * Posicional AI - Plays a strategic, positional game
 * Focuses on controlling key squares, pawn structure, and piece placement
 */
class Posicional extends BaseAI {
  constructor(difficulty = 7) {
    super(difficulty);
    this.name = 'Posicional';
    this.description = 'Busca posiciones sólidas, control del centro y pequeñas ventajas posicionales.';
    this.style = 'positional';
    this.positionalFactor = 0.4 + (this.difficulty * 0.04); // 0.44 to 0.8
    
    // Define positional weights for different squares
    this.centerSquares = ['d4', 'd5', 'e4', 'e5', 'c3', 'c6', 'f3', 'f6'];
    this.weakSquares = ['d5', 'e5', 'd4', 'e4']; // Typically weak in many openings
    this.outpostSquares = ['d5', 'e5', 'd4', 'e4', 'c5', 'f5', 'c4', 'f4'];
  }

  /**
   * Get the best move using a positional strategy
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

    // Evaluate all moves with positional preferences
    const evaluatedMoves = moves.map(move => ({
      move,
      score: this.evaluateMove(move)
    }));

    // Sort by score (descending)
    evaluatedMoves.sort((a, b) => b.score - a.score);

    // Select a move, with some randomness based on difficulty
    const topMoves = evaluatedMoves.slice(0, Math.max(3, Math.floor(moves.length * 0.35)));
    const selectedMove = this.selectWithRandomness(topMoves, 0.75);

    return {
      move: selectedMove.move.san,
      evaluation: selectedMove.score,
      explanation: this.getMoveExplanation(selectedMove.move)
    };
  }

  /**
   * Evaluate a move based on positional criteria
   * @param {Object} move - The move to evaluate
   * @returns {number} The move's score
   */
  evaluateMove(move) {
    let score = 0;
    const board = this.engine.board();
    
    // Make the move on a temporary board
    const tempGame = new Chess(this.engine.fen());
    tempGame.move(move);
    
    // Material considerations (standard value)
    if (move.captured) {
      const pieceValues = { p: 1, n: 3, b: 3, r: 5, q: 9 };
      score += (pieceValues[move.captured] || 0);
    }
    
    // Control of the center
    const centerControl = this.evaluateCenterControl(tempGame);
    score += centerControl * 0.6;
    
    // Pawn structure evaluation
    const pawnStructure = this.evaluatePawnStructure(tempGame);
    score += pawnStructure * 0.7;
    
    // Piece activity and placement
    const piecePlacement = this.evaluatePiecePlacement(tempGame, move);
    score += piecePlacement * 0.8;
    
    // King safety
    const kingSafety = this.evaluateKingSafety(tempGame, this.findKingSquare(tempGame, tempGame.turn()));
    score += kingSafety * 0.5;
    
    // Space advantage
    const spaceAdvantage = this.evaluateSpaceAdvantage(tempGame);
    score += spaceAdvantage * 0.4;
    
    // Development in the opening
    if (this.engine.history().length < 15) {
      const development = this.evaluateDevelopment(tempGame, move);
      score += development * 0.6;
      
      // Bonus for castling
      if (move.san === 'O-O' || move.san === 'O-O-O') {
        score += 0.5;
      }
    }
    
    // Penalize moving pieces multiple times in the opening without good reason
    if (this.engine.history().length < 15 && move.piece !== 'p' && move.piece !== 'k') {
      const pieceMoves = this.engine.history().filter(m => 
        m.includes(move.piece.toUpperCase()) || m.includes(move.piece.toLowerCase())
      );
      if (pieceMoves.length > 1) {
        score -= 0.2;
      }
    }
    
    // Randomness based on difficulty
    const randomFactor = 0.9 + (Math.random() * 0.2 * this.positionalFactor);
    
    return score * randomFactor;
  }
  
  /**
   * Evaluate piece placement and activity
   */
  evaluatePiecePlacement(game, move) {
    let score = 0;
    const color = game.turn();
    const piece = game.get(move.to);
    
    if (!piece) return 0;
    
    // Piece-square tables (simplified)
    const pieceScores = {
      p: this.getPawnScores(),
      n: this.getKnightScores(),
      b: this.getBishopScores(),
      r: this.getRookScores(),
      q: this.getQueenScores(),
      k: this.getKingScores(game.history().length < 15) // Different for opening/endgame
    };
    
    // Get the square index (0-63)
    const file = move.to.charCodeAt(0) - 'a'.charCodeAt(0);
    const rank = 7 - (parseInt(move.to[1]) - 1);
    const squareIndex = rank * 8 + file;
    
    // Get the score for this piece on this square
    const pieceType = piece.type.toLowerCase();
    if (pieceScores[pieceType]) {
      const squareScore = pieceScores[pieceType][color === 'w' ? squareIndex : 63 - squareIndex];
      score += squareScore * 0.1; // Scale down the effect
    }
    
    // Bonus for controlling key squares
    if (this.centerSquares.includes(move.to)) {
      score += 0.3;
    }
    
    // Bonus for outposts (protected knights/bishops on opponent's side)
    if (this.isOutpost(game, move.to, color)) {
      score += 0.4;
    }
    
    return score;
  }
  
  /**
   * Check if a square is an outpost for the given color
   */
  isOutpost(game, square, color) {
    if (!this.outpostSquares.includes(square)) return false;
    
    const rank = parseInt(square[1]);
    const isAdvanced = (color === 'w' && rank >= 5) || (color === 'b' && rank <= 4);
    
    if (!isAdvanced) return false;
    
    // Check if the square is protected by a pawn
    const defendingPawns = game.attackers(square, color).filter(sq => {
      const piece = game.get(sq);
      return piece && piece.type === 'p';
    });
    
    return defendingPawns.length > 0;
  }
  
  /**
   * Evaluate space advantage
   */
  evaluateSpaceAdvantage(game) {
    let space = 0;
    const color = game.turn();
    const opponentColor = color === 'w' ? 'b' : 'w';
    
    // Count controlled squares in opponent's half
    for (let rank = color === 'w' ? 4 : 3; rank < 8; rank++) {
      for (let file = 0; file < 8; file++) {
        const square = String.fromCharCode(97 + file) + (rank + 1);
        const attackers = game.attackers(square, color);
        const defenders = game.attackers(square, opponentColor);
        
        if (attackers.length > defenders.length) {
          space += 0.1;
        }
      }
    }
    
    return space;
  }
  
  // Piece-square tables (simplified)
  getPawnScores() {
    return [
      0,  0,  0,  0,  0,  0,  0,  0,
      5, 10, 10,-20,-20, 10, 10,  5,
      5, -5,-10,  0,  0,-10, -5,  5,
      0,  0,  0, 20, 20,  0,  0,  0,
      5,  5, 10, 25, 25, 10,  5,  5,
     10, 10, 20, 30, 30, 20, 10, 10,
     50, 50, 50, 50, 50, 50, 50, 50,
      0,  0,  0,  0,  0,  0,  0,  0
    ];
  }
  
  getKnightScores() {
    return [
      -50,-40,-30,-30,-30,-30,-40,-50,
      -40,-20,  0,  0,  0,  0,-20,-40,
      -30,  0, 10, 15, 15, 10,  0,-30,
      -30,  5, 15, 20, 20, 15,  5,-30,
      -30,  0, 15, 20, 20, 15,  0,-30,
      -30,  5, 10, 15, 15, 10,  5,-30,
      -40,-20,  0,  5,  5,  0,-20,-40,
      -50,-40,-30,-30,-30,-30,-40,-50
    ];
  }
  
  getBishopScores() {
    return [
      -20,-10,-10,-10,-10,-10,-10,-20,
      -10,  0,  0,  0,  0,  0,  0,-10,
      -10,  0,  5, 10, 10,  5,  0,-10,
      -10,  5,  5, 10, 10,  5,  5,-10,
      -10,  0, 10, 10, 10, 10,  0,-10,
      -10, 10, 10, 10, 10, 10, 10,-10,
      -10,  5,  0,  0,  0,  0,  5,-10,
      -20,-10,-10,-10,-10,-10,-10,-20
    ];
  }
  
  getRookScores() {
    return [
      0,  0,  0,  0,  0,  0,  0,  0,
      5, 10, 10, 10, 10, 10, 10,  5,
     -5,  0,  0,  0,  0,  0,  0, -5,
     -5,  0,  0,  0,  0,  0,  0, -5,
     -5,  0,  0,  0,  0,  0,  0, -5,
     -5,  0,  0,  0,  0,  0,  0, -5,
     -5,  0,  0,  0,  0,  0,  0, -5,
      0,  0,  0,  5,  5,  0,  0,  0
    ];
  }
  
  getQueenScores() {
    return [
      -20,-10,-10, -5, -5,-10,-10,-20,
      -10,  0,  0,  0,  0,  0,  0,-10,
      -10,  0,  5,  5,  5,  5,  0,-10,
       -5,  0,  5,  5,  5,  5,  0, -5,
        0,  0,  5,  5,  5,  5,  0, -5,
      -10,  5,  5,  5,  5,  5,  0,-10,
      -10,  0,  5,  0,  0,  0,  0,-10,
      -20,-10,-10, -5, -5,-10,-10,-20
    ];
  }
  
  getKingScores(opening) {
    if (opening) {
      // Opening/early middlegame - king safety is crucial
      return [
        -30,-40,-40,-50,-50,-40,-40,-30,
        -30,-40,-40,-50,-50,-40,-40,-30,
        -30,-40,-40,-50,-50,-40,-40,-30,
        -30,-40,-40,-50,-50,-40,-40,-30,
        -20,-30,-30,-40,-40,-30,-30,-20,
        -10,-20,-20,-20,-20,-20,-20,-10,
         20, 20,  0,  0,  0,  0, 20, 20,
         20, 30, 10,  0,  0, 10, 30, 20
      ];
    } else {
      // Endgame - king becomes an active piece
      return [
        -50,-40,-30,-20,-20,-30,-40,-50,
        -30,-20,-10,  0,  0,-10,-20,-30,
        -30,-10, 20, 30, 30, 20,-10,-30,
        -30,-10, 30, 40, 40, 30,-10,-30,
        -30,-10, 30, 40, 40, 30,-10,-30,
        -30,-10, 20, 30, 30, 20,-10,-30,
        -30,-30,  0,  0,  0,  0,-30,-30,
        -50,-30,-30,-30,-30,-30,-30,-50
      ];
    }
  }
  
  /**
   * Get a human-readable explanation for a move
   */
  getMoveExplanation(move) {
    const explanations = [
      `Mejora la posición de ${move.piece} en ${move.to}`,
      `Controla casillas clave en el centro`,
      `Fortalecimiento de la estructura de peones`,
      `Desarrollo armonioso de las piezas`,
      `Preparación para el ataque en el flanco ${move.to.charCodeAt(0) < 'e'.charCodeAt(0) ? 'de dama' : 'de rey'}`,
      `Mejora la coordinación de las piezas`,
      `Gana espacio en el tablero`
    ];
    
    if (this.centerSquares.includes(move.to)) {
      explanations.push(`Controla la casilla central ${move.to}`);
    }
    
    if (this.isOutpost(this.engine, move.to, this.engine.turn())) {
      explanations.push(`Establece una pieza en la casilla fuerte ${move.to}`);
    }
    
    if (move.san === 'O-O' || move.san === 'O-O-O') {
      explanations.push('Enroque para mayor seguridad del rey y conexión de torres');
    }
    
    if (move.captured) {
      explanations.push(`Intercambio ventajoso en ${move.to}`);
    }
    
    return explanations[Math.floor(Math.random() * explanations.length)];
  }
}

module.exports = Posicional;
