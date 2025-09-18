import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GameModeCategories } from '../services/GameModes';
import ChessBoard from '../components/ChessBoard';
import '../styles/App.css';
import '../styles/GameModesList.css';

const GameModesList = () => {
  const navigate = useNavigate();
  const [selectedMode, setSelectedMode] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('classic');
  const [previewBoard, setPreviewBoard] = useState(null);

  // Categorías de modos de juego
  const categories = {
    classic: 'Modos Clásicos',
    special: 'Modos Especiales',
    tournament: 'Torneos',
    unique: 'Modos Únicos'
  };

  // Obtener modos de la categoría seleccionada
  const modesInCategory = GameModeCategories[selectedCategory] || [];

  // Iniciar un juego con el modo seleccionado
  const startGame = (mode) => {
    // Aquí se podría navegar a una página de juego o mostrar opciones adicionales
    console.log(`Iniciando juego en modo: ${mode.name}`);
    // navigate(`/play/${mode.id}`);
  };

  // Mostrar vista previa del tablero
  const showBoardPreview = (mode) => {
    setPreviewBoard(mode);
  };

  return (
    <div className="game-modes-container">
      <header className="header">
        <h1>Chess Master - Modos de Juego</h1>
        <p>Selecciona un modo para comenzar a jugar</p>
      </header>

      <div className="categories">
        {Object.keys(categories).map(category => (
          <button
            key={category}
            className={`category-button ${selectedCategory === category ? 'active' : ''}`}
            onClick={() => {
              setSelectedCategory(category);
              setSelectedMode(null);
              setPreviewBoard(null);
            }}
          >
            {categories[category]}
          </button>
        ))}
      </div>

      <div className="modes-grid">
        {modesInCategory.map(mode => (
          <div 
            key={mode.id} 
            className={`mode-card ${selectedMode?.id === mode.id ? 'selected' : ''}`}
            onClick={() => {
              setSelectedMode(mode);
              showBoardPreview(mode);
            }}
          >
            <h3>{mode.name}</h3>
            <p>{mode.description}</p>
            <div className="mode-badges">
              <span className="badge badge-time">{formatTime(mode.timeControl)}</span>
              {mode.specialElements && Object.keys(mode.specialElements).length > 0 && (
                <span className="badge badge-special">Reglas Especiales</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {selectedMode && (
        <div className="mode-details">
          <div className="mode-info">
            <h2>{selectedMode.name}</h2>
            <p>{selectedMode.description}</p>
            <p><strong>Tiempo:</strong> {formatTime(selectedMode.timeControl)}</p>
            <p><strong>Tablero:</strong> {selectedMode.boardType} ({selectedMode.boardSize})</p>
            {selectedMode.specialElements && Object.keys(selectedMode.specialElements).length > 0 && (
              <p><strong>Elementos especiales:</strong> {Object.keys(selectedMode.specialElements).join(', ')}</p>
            )}
            <div className="mode-actions">
              <button 
                className="action-button start"
                onClick={() => startGame(selectedMode)}
              >
                Iniciar Partida
              </button>
              <button 
                className="action-button back"
                onClick={() => {
                  setSelectedMode(null);
                  setPreviewBoard(null);
                }}
              >
                Volver a la lista
              </button>
            </div>
          </div>
          
          {previewBoard && (
            <div className="board-preview">
              <h3>Vista previa del tablero</h3>
              <ChessBoard 
                mode={previewBoard}
                playerWhite={{ id: 'player1', name: 'Jugador' }}
                playerBlack={{ id: 'ai', name: 'IA' }}
              />
            </div>
          )}
        </div>
      )}

      <footer className="footer">
        <p>Chess Master - Selección de Modos de Juego</p>
      </footer>
    </div>
  );
};

// Función para formatear el tiempo de control
const formatTime = (timeControl) => {
  if (!timeControl) return 'N/A';
  
  const minutes = Math.floor(timeControl.initial / 60);
  const increment = timeControl.increment;
  
  if (timeControl.initial === 0) {
    return 'Sin límite';
  }
  
  if (timeControl.initial >= 86400) {
    return 'Diario';
  }
  
  return `${minutes}+${increment}`;
};

export default GameModesList;