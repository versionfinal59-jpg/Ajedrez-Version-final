import React, { useState } from 'react';
import '../styles/History.css';

const History = () => {
  const [selectedGame, setSelectedGame] = useState(null);

  // Datos de ejemplo para partidas históricas
  const historicalGames = [
    {
      id: 1,
      title: "La Inmortal",
      players: "Anderssen vs Kieseritzky",
      year: 1851,
      description: "Una de las partidas más famosas de la historia del ajedrez, donde Anderssen sacrificó ambas torres, un alfil y la dama para dar mate.",
      difficulty: "Intermedio",
      image: "🏰"
    },
    {
      id: 2,
      title: "La Ópera",
      players: "Morphy vs Duque de Brunswick y Conde Isouard",
      year: 1858,
      description: "Partida jugada en la Ópera de París, donde Morphy demostró los principios del desarrollo rápido y el control del centro.",
      difficulty: "Principiante",
      image: "🎭"
    },
    {
      id: 3,
      title: "El Mate de la Escalera",
      players: "Fischer vs Benko",
      year: 1963,
      description: "Bobby Fischer ejecuta un brillante mate de torre y caballo conocido como 'mate de la escalera'.",
      difficulty: "Avanzado",
      image: "🏆"
    },
    {
      id: 4,
      title: "El Ataque Marshall",
      players: "Marshall vs Capablanca",
      year: 1918,
      description: "Frank Marshall sorprendió a Capablanca con un sacrificio de peón preparado durante años, aunque Capablanca logró defenderse.",
      difficulty: "Avanzado",
      image: "⚔️"
    }
  ];

  // Renderizar la lista de partidas históricas
  const renderGamesList = () => {
    return (
      <div className="history-games-grid">
        {historicalGames.map(game => (
          <div 
            key={game.id} 
            className="history-game-card"
            onClick={() => setSelectedGame(game)}
          >
            <div className="game-icon">{game.image}</div>
            <h3>{game.title}</h3>
            <p className="game-players">{game.players}</p>
            <p className="game-year">{game.year}</p>
            <span className={`badge badge-${game.difficulty.toLowerCase()}`}>
              {game.difficulty}
            </span>
          </div>
        ))}
      </div>
    );
  };

  // Renderizar el detalle de la partida seleccionada
  const renderGameDetail = () => {
    if (!selectedGame) return null;

    return (
      <div className="history-game-detail">
        <div className="game-header">
          <h2>{selectedGame.title}</h2>
          <p className="game-subtitle">{selectedGame.players} ({selectedGame.year})</p>
        </div>
        
        <div className="game-description">
          <p>{selectedGame.description}</p>
        </div>
        
        <div className="game-board-placeholder">
          <div className="board-message">
            <span className="board-icon">♟️</span>
            <p>Tablero interactivo</p>
            <p>Juega movimiento a movimiento esta partida histórica</p>
          </div>
        </div>
        
        <div className="game-lessons">
          <h3>Lecciones de esta partida:</h3>
          <ul>
            <li>Desarrollo de piezas y control del centro</li>
            <li>Sacrificios tácticos para obtener ventaja</li>
            <li>Coordinación de piezas en el ataque</li>
          </ul>
        </div>
        
        <div className="game-actions">
          <button className="btn-action" onClick={() => setSelectedGame(null)}>Volver a la lista</button>
          <button className="btn-action primary">Comenzar partida</button>
          <button className="btn-action">Ver análisis completo</button>
        </div>
      </div>
    );
  };

  // Renderizar los retos diarios
  const renderDailyChallenges = () => {
    return (
      <div className="daily-challenges">
        <h3>Retos diarios</h3>
        <div className="challenges-list">
          <div className="challenge-card">
            <div className="challenge-icon">🏅</div>
            <div className="challenge-info">
              <h4>Puzzle del día</h4>
              <p>Resuelve el puzzle diario y gana 50 puntos</p>
            </div>
            <button className="btn-challenge">Jugar</button>
          </div>
          <div className="challenge-card">
            <div className="challenge-icon">🎯</div>
            <div className="challenge-info">
              <h4>Misión: Siciliana</h4>
              <p>Gana 3 partidas usando la Defensa Siciliana</p>
              <div className="progress-bar">
                <div className="progress" style={{ width: '33%' }}>1/3</div>
              </div>
            </div>
            <button className="btn-challenge">Jugar</button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="container">
      <div className="header">
        <h1>Aprendizaje Gamificado</h1>
      </div>

      <div className="history-container">
        {!selectedGame ? (
          <>
            <div className="history-intro">
              <h2>Modo Historia</h2>
              <p>Juega y aprende de las partidas más famosas de la historia del ajedrez</p>
            </div>
            
            {renderDailyChallenges()}
            
            <div className="history-games">
              <h3>Partidas Históricas</h3>
              {renderGamesList()}
            </div>
            
            <div className="virtual-rewards">
              <h3>Tus Premios Virtuales</h3>
              <div className="rewards-showcase">
                <div className="reward-item">
                  <div className="reward-icon">🏆</div>
                  <p>Campeón Novato</p>
                </div>
                <div className="reward-item">
                  <div className="reward-icon">🥈</div>
                  <p>Segundo Lugar</p>
                </div>
                <div className="reward-item locked">
                  <div className="reward-icon">❓</div>
                  <p>Bloqueado</p>
                </div>
              </div>
            </div>
          </>
        ) : (
          renderGameDetail()
        )}
      </div>

      <div className="footer">
        <p>AjedrezTorns - Aprendizaje Gamificado</p>
      </div>
    </div>
  );
};

export default History;