import React, { useState, useEffect } from 'react';
import '../styles/ChessBoard.css';
import boardManager from '../services/BoardManager';

const ChessBoard = ({ boardId, mode, playerWhite, playerBlack, onMove, onGameEnd }) => {
  const [board, setBoard] = useState(null);
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [possibleMoves, setPossibleMoves] = useState([]);
  const [pieces, setPieces] = useState([]);

  // Inicializar el tablero
  useEffect(() => {
    if (!boardId && mode) {
      // Crear un nuevo tablero si no se proporciona un ID
      const newBoard = boardManager.createBoard(
        mode.id, 
        playerWhite || { id: 'player1', name: 'Jugador 1' }, 
        playerBlack || { id: 'player2', name: 'Jugador 2' }
      );
      setBoard(newBoard);
    } else if (boardId) {
      // Cargar un tablero existente
      const existingBoard = boardManager.getBoard(boardId);
      if (existingBoard) {
        setBoard(existingBoard);
      }
    }
  }, [boardId, mode, playerWhite, playerBlack]);

  // Actualizar piezas cuando cambia el tablero
  useEffect(() => {
    if (board) {
      const parsedPieces = parseFEN(board.position);
      setPieces(parsedPieces);
    }
  }, [board]);

  // Parsear la notación FEN para obtener las piezas
  const parseFEN = (fen) => {
    const parsedPieces = [];
    const [position] = fen.split(' ');
    const rows = position.split('/');
    
    rows.forEach((row, rowIndex) => {
      let colIndex = 0;
      
      for (let i = 0; i < row.length; i++) {
        const char = row[i];
        
        if (/\d/.test(char)) {
          // Si es un número, avanzar esas columnas
          colIndex += parseInt(char, 10);
        } else {
          // Si es una pieza, añadirla al array
          const pieceColor = char === char.toUpperCase() ? 'white' : 'black';
          const pieceType = char.toLowerCase();
          
          parsedPieces.push({
            type: pieceType,
            color: pieceColor,
            position: { row: rowIndex, col: colIndex }
          });
          
          colIndex++;
        }
      }
    });
    
    return parsedPieces;
  };

  // Manejar clic en una casilla
  const handleSquareClick = (row, col) => {
    if (!board || board.status !== 'active') return;
    
    const clickedSquare = { row, col };
    const clickedPiece = pieces.find(p => 
      p.position.row === row && p.position.col === col
    );
    
    // Si ya hay una casilla seleccionada, intentar mover
    if (selectedSquare) {
      const selectedPiece = pieces.find(p => 
        p.position.row === selectedSquare.row && p.position.col === selectedSquare.col
      );
      
      // Si se hace clic en la misma casilla, deseleccionar
      if (selectedSquare.row === row && selectedSquare.col === col) {
        setSelectedSquare(null);
        setPossibleMoves([]);
        return;
      }
      
      // Si se hace clic en una casilla válida para mover
      if (possibleMoves.some(move => move.row === row && move.col === col)) {
        // Crear objeto de movimiento
        const move = {
          from: algebraicNotation(selectedSquare.row, selectedSquare.col),
          to: algebraicNotation(row, col),
          piece: selectedPiece.type,
          color: selectedPiece.color === 'white' ? 'w' : 'b',
          capture: !!clickedPiece
        };
        
        // Realizar el movimiento
        try {
          const updatedBoard = boardManager.makeMove(board.id, move);
          setBoard({ ...updatedBoard });
          
          // Notificar al componente padre
          if (onMove) onMove(move, updatedBoard);
          
          // Verificar fin de juego
          if (updatedBoard.status === 'finished' && onGameEnd) {
            onGameEnd(updatedBoard);
          }
        } catch (error) {
          console.error('Error al realizar movimiento:', error);
        }
        
        // Limpiar selección
        setSelectedSquare(null);
        setPossibleMoves([]);
        return;
      }
    }
    
    // Si se hace clic en una pieza propia, seleccionarla
    if (clickedPiece) {
      setSelectedSquare(clickedSquare);
      // Calcular movimientos posibles (simplificado)
      const moves = calculatePossibleMoves(clickedPiece, pieces, board);
      setPossibleMoves(moves);
    } else {
      setSelectedSquare(null);
      setPossibleMoves([]);
    }
  };

  // Convertir coordenadas a notación algebraica
  const algebraicNotation = (row, col) => {
    const files = 'abcdefgh';
    const ranks = '87654321';
    return files[col] + ranks[row];
  };

  // Calcular movimientos posibles (implementación simplificada)
  const calculatePossibleMoves = (piece, allPieces, board) => {
    // En una implementación real, esto sería mucho más complejo
    // y dependería de las reglas específicas del modo de juego
    const moves = [];
    const { row, col } = piece.position;
    
    // Ejemplo simple para un peón blanco
    if (piece.type === 'p' && piece.color === 'white') {
      // Movimiento hacia adelante
      if (row > 0 && !getPieceAt(row - 1, col, allPieces)) {
        moves.push({ row: row - 1, col });
        
        // Doble movimiento desde la posición inicial
        if (row === 6 && !getPieceAt(row - 2, col, allPieces)) {
          moves.push({ row: row - 2, col });
        }
      }
      
      // Capturas en diagonal
      if (row > 0 && col > 0) {
        const captureLeft = getPieceAt(row - 1, col - 1, allPieces);
        if (captureLeft && captureLeft.color !== piece.color) {
          moves.push({ row: row - 1, col: col - 1 });
        }
      }
      
      if (row > 0 && col < 7) {
        const captureRight = getPieceAt(row - 1, col + 1, allPieces);
        if (captureRight && captureRight.color !== piece.color) {
          moves.push({ row: row - 1, col: col + 1 });
        }
      }
    }
    
    // Ejemplo simple para un peón negro
    if (piece.type === 'p' && piece.color === 'black') {
      // Movimiento hacia adelante
      if (row < 7 && !getPieceAt(row + 1, col, allPieces)) {
        moves.push({ row: row + 1, col });
        
        // Doble movimiento desde la posición inicial
        if (row === 1 && !getPieceAt(row + 2, col, allPieces)) {
          moves.push({ row: row + 2, col });
        }
      }
      
      // Capturas en diagonal
      if (row < 7 && col > 0) {
        const captureLeft = getPieceAt(row + 1, col - 1, allPieces);
        if (captureLeft && captureLeft.color !== piece.color) {
          moves.push({ row: row + 1, col: col - 1 });
        }
      }
      
      if (row < 7 && col < 7) {
        const captureRight = getPieceAt(row + 1, col + 1, allPieces);
        if (captureRight && captureRight.color !== piece.color) {
          moves.push({ row: row + 1, col: col + 1 });
        }
      }
    }
    
    return moves;
  };

  // Obtener pieza en una posición específica
  const getPieceAt = (row, col, allPieces) => {
    return allPieces.find(p => 
      p.position.row === row && p.position.col === col
    );
  };

  // Renderizar el tablero
  const renderBoard = () => {
    if (!board) return null;
    
    const boardSize = board.boardSize.split('x').map(Number);
    const rows = boardSize[0];
    const cols = boardSize[1];
    
    const squares = [];
    
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const isLight = (row + col) % 2 === 0;
        const piece = pieces.find(p => 
          p.position.row === row && p.position.col === col
        );
        
        const isSelected = selectedSquare && 
          selectedSquare.row === row && 
          selectedSquare.col === col;
        
        const isPossibleMove = possibleMoves.some(move => 
          move.row === row && move.col === col
        );
        
        // Aplicar efectos visuales especiales según el modo
        const specialClass = getSpecialSquareClass(row, col, board);
        
        squares.push(
          <div 
            key={`${row}-${col}`}
            className={`
              chess-square 
              ${isLight ? 'light-square' : 'dark-square'}
              ${isSelected ? 'selected-square' : ''}
              ${isPossibleMove ? 'possible-move' : ''}
              ${specialClass}
            `}
            onClick={() => handleSquareClick(row, col)}
          >
            {piece && (
              <div 
                className={`chess-piece ${piece.color} ${piece.type}`}
                style={{ 
                  color: board.pieceColors[piece.color] 
                }}
              >
                {getPieceSymbol(piece.type)}
              </div>
            )}
            {/* Coordenadas en los bordes */}
            {col === 0 && (
              <div className="square-coordinate rank">
                {8 - row}
              </div>
            )}
            {row === 7 && (
              <div className="square-coordinate file">
                {String.fromCharCode(97 + col)}
              </div>
            )}
          </div>
        );
      }
    }
    
    return (
      <div 
        className="chess-board"
        style={{ 
          gridTemplateRows: `repeat(${rows}, 1fr)`,
          gridTemplateColumns: `repeat(${cols}, 1fr)`
        }}
      >
        {squares}
      </div>
    );
  };

  // Obtener símbolo Unicode para cada tipo de pieza
  const getPieceSymbol = (type) => {
    const symbols = {
      'k': '♚', // Rey
      'q': '♛', // Dama
      'r': '♜', // Torre
      'b': '♝', // Alfil
      'n': '♞', // Caballo
      'p': '♟' // Peón
    };
    
    return symbols[type] || '';
  };

  // Obtener clase especial para casillas según el modo de juego
  const getSpecialSquareClass = (row, col, board) => {
    if (!board || !board.specialElements) return '';
    
    // Centro destacado para King of the Hill
    if (board.specialElements.centerHighlight && 
        row >= 3 && row <= 4 && col >= 3 && col <= 4) {
      return 'center-highlight';
    }
    
    // Línea de meta para Racing Kings
    if (board.specialElements.finishLine && row === 0) {
      return 'finish-line';
    }
    
    return '';
  };

  // Renderizar información del modo de juego
  const renderGameInfo = () => {
    if (!board) return null;
    
    return (
      <div className="game-info">
        <div className="mode-name">{board.modeName}</div>
        <div className="players">
          <div className="player white">{board.players.white.name}</div>
          <div className="vs">vs</div>
          <div className="player black">{board.players.black.name}</div>
        </div>
        {renderSpecialInfo()}
      </div>
    );
  };

  // Renderizar información especial según el modo
  const renderSpecialInfo = () => {
    if (!board || !board.specialElements) return null;
    
    // Contador de jaques para Three Check
    if (board.checkCounter) {
      return (
        <div className="special-info check-counter">
          <div>Jaques Blancos: {board.checkCounter.white}/3</div>
          <div>Jaques Negros: {board.checkCounter.black}/3</div>
        </div>
      );
    }
    
    return null;
  };

  // Renderizar controles del juego
  const renderGameControls = () => {
    if (!board) return null;
    
    return (
      <div className="game-controls">
        {board.status === 'ready' && (
          <button 
            className="start-game"
            onClick={() => {
              const updatedBoard = boardManager.startGame(board.id);
              setBoard({ ...updatedBoard });
            }}
          >
            Iniciar Partida
          </button>
        )}
        
        {board.status === 'active' && (
          <button 
            className="pause-game"
            onClick={() => {
              const updatedBoard = boardManager.pauseGame(board.id);
              setBoard({ ...updatedBoard });
            }}
          >
            Pausar
          </button>
        )}
        
        {board.status === 'paused' && (
          <button 
            className="resume-game"
            onClick={() => {
              const updatedBoard = boardManager.startGame(board.id);
              setBoard({ ...updatedBoard });
            }}
          >
            Reanudar
          </button>
        )}
        
        <button 
          className="resign-game"
          onClick={() => {
            const result = board.players.white.id === 'player1' ? '0-1' : '1-0';
            const updatedBoard = boardManager.finishGame(board.id, result);
            setBoard({ ...updatedBoard });
            if (onGameEnd) onGameEnd(updatedBoard);
          }}
        >
          Abandonar
        </button>
      </div>
    );
  };

  return (
    <div className={`chess-board-container ${board?.boardType || 'standard'}`}>
      {renderGameInfo()}
      {renderBoard()}
      {renderGameControls()}
    </div>
  );
};

export default ChessBoard;