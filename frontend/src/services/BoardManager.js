// Sistema de gestión de tableros independientes
import { AllGameModes } from './GameModes';

class BoardManager {
  constructor() {
    this.activeBoards = new Map(); // Mapa de tableros activos: ID -> configuración
    this.boardCounter = 0; // Contador para generar IDs únicos
  }

  // Crear un nuevo tablero para un modo de juego específico
  createBoard(modeId, playerWhite, playerBlack) {
    const gameMode = AllGameModes[modeId];
    if (!gameMode) {
      throw new Error(`Modo de juego no encontrado: ${modeId}`);
    }

    const boardId = `board-${++this.boardCounter}`;
    
    // Configuración del tablero basada en el modo de juego
    const boardConfig = {
      id: boardId,
      modeId,
      modeName: gameMode.name,
      boardType: gameMode.boardType,
      boardSize: gameMode.boardSize,
      pieceColors: gameMode.pieceColors,
      timeControl: { ...gameMode.timeControl },
      rules: gameMode.rules,
      specialElements: gameMode.specialElements || {},
      players: {
        white: playerWhite,
        black: playerBlack
      },
      status: 'ready', // ready, active, paused, finished
      startTime: null,
      moves: [],
      position: this.getInitialPosition(gameMode),
      createdAt: new Date().toISOString()
    };

    // Almacenar el tablero en el mapa de tableros activos
    this.activeBoards.set(boardId, boardConfig);
    
    return boardConfig;
  }

  // Obtener la posición inicial según el modo de juego
  getInitialPosition(gameMode) {
    // Posición FEN estándar para ajedrez normal
    let position = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    
    // Modificar según reglas especiales
    switch (gameMode.rules) {
      case 'chess960':
        position = this.generateChess960Position();
        break;
      case 'horde':
        position = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/PPPPPPPP w kq - 0 1';
        break;
      case 'kingRandom':
        position = '4k3/8/8/8/8/8/8/4K3 w - - 0 1';
        break;
      case 'pawnBattle':
        position = '4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1';
        break;
      // Otros casos especiales...
    }
    
    return position;
  }

  // Generar posición aleatoria para Chess960
  generateChess960Position() {
    // Implementación simplificada de Chess960
    return 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  }

  // Obtener un tablero por su ID
  getBoard(boardId) {
    return this.activeBoards.get(boardId);
  }

  // Obtener todos los tableros activos
  getAllBoards() {
    return Array.from(this.activeBoards.values());
  }

  // Obtener tableros filtrados por estado
  getBoardsByStatus(status) {
    return Array.from(this.activeBoards.values())
      .filter(board => board.status === status);
  }

  // Obtener tableros de un jugador específico
  getBoardsByPlayer(playerId) {
    return Array.from(this.activeBoards.values())
      .filter(board => 
        board.players.white.id === playerId || 
        board.players.black.id === playerId
      );
  }

  // Iniciar una partida en un tablero
  startGame(boardId) {
    const board = this.activeBoards.get(boardId);
    if (!board) {
      throw new Error(`Tablero no encontrado: ${boardId}`);
    }
    
    board.status = 'active';
    board.startTime = new Date().toISOString();
    
    return board;
  }

  // Pausar una partida
  pauseGame(boardId) {
    const board = this.activeBoards.get(boardId);
    if (!board) {
      throw new Error(`Tablero no encontrado: ${boardId}`);
    }
    
    board.status = 'paused';
    
    return board;
  }

  // Finalizar una partida
  finishGame(boardId, result) {
    const board = this.activeBoards.get(boardId);
    if (!board) {
      throw new Error(`Tablero no encontrado: ${boardId}`);
    }
    
    board.status = 'finished';
    board.result = result; // 1-0, 0-1, 1/2-1/2
    
    return board;
  }

  // Realizar un movimiento en un tablero
  makeMove(boardId, move) {
    const board = this.activeBoards.get(boardId);
    if (!board) {
      throw new Error(`Tablero no encontrado: ${boardId}`);
    }
    
    // Validar el movimiento según las reglas del modo
    if (!this.isValidMove(board, move)) {
      throw new Error('Movimiento inválido');
    }
    
    // Añadir el movimiento al historial
    board.moves.push({
      ...move,
      timestamp: new Date().toISOString()
    });
    
    // Actualizar la posición del tablero
    board.position = this.calculateNewPosition(board, move);
    
    // Aplicar efectos especiales según el modo de juego
    this.applySpecialEffects(board, move);
    
    return board;
  }

  // Validar un movimiento según las reglas del modo
  isValidMove(board, move) {
    // Implementación básica, en la práctica se usaría una biblioteca de ajedrez
    return true;
  }

  // Calcular nueva posición después de un movimiento
  calculateNewPosition(board, move) {
    // Implementación básica, en la práctica se usaría una biblioteca de ajedrez
    return board.position;
  }

  // Aplicar efectos especiales según el modo de juego
  applySpecialEffects(board, move) {
    const gameMode = AllGameModes[board.modeId];
    
    if (!gameMode || !gameMode.specialElements) {
      return;
    }
    
    // Aplicar efectos según el modo
    if (gameMode.specialElements.explosionEffect && move.capture) {
      this.applyExplosionEffect(board, move);
    }
    
    if (gameMode.specialElements.checkCounter && move.check) {
      this.incrementCheckCounter(board, move);
    }
    
    // Otros efectos especiales...
  }

  // Efecto de explosión para modo Atomic
  applyExplosionEffect(board, move) {
    // Implementación del efecto de explosión
    console.log(`Explosión en ${move.to} afectando casillas adyacentes`);
  }

  // Incrementar contador de jaques para Three Check
  incrementCheckCounter(board, move) {
    if (!board.checkCounter) {
      board.checkCounter = { white: 0, black: 0 };
    }
    
    const side = move.color === 'w' ? 'white' : 'black';
    board.checkCounter[side]++;
    
    console.log(`Jaque #${board.checkCounter[side]} por ${side}`);
    
    // Verificar victoria en Three Check
    if (board.checkCounter[side] >= 3) {
      board.status = 'finished';
      board.result = side === 'white' ? '1-0' : '0-1';
    }
  }

  // Eliminar un tablero
  removeBoard(boardId) {
    return this.activeBoards.delete(boardId);
  }
}

// Exportar una instancia única del gestor de tableros
const boardManager = new BoardManager();
export default boardManager;