import React, { useState } from 'react';
import '../styles/Analysis.css';

const Analysis = () => {
  const [activeTab, setActiveTab] = useState('analysis');
  
  // Datos de ejemplo para el análisis
  const analysisData = {
    position: "rnbqkbnr/pp1ppppp/8/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2",
    evaluation: -0.3,
    bestMove: "d5",
    explanation: "La Defensa Siciliana es una respuesta agresiva a 1.e4. Ahora que las blancas han desarrollado su caballo a f3, puedes considerar d5 para disputar el centro inmediatamente.",
    similarGame: "Esta posición es similar a Kasparov vs Karpov, Mundial 1985, donde Kasparov jugó d5 y obtuvo ventaja posicional.",
    recommendedStudy: "Para mejorar en la Defensa Siciliana, recomiendo estudiar 'Sicilian Defense: The Definitive Guide' de John Emms."
  };

  // Renderizar el tablero de ajedrez (simplificado)
  const renderChessboard = () => {
    return (
      <div className="chessboard-container">
        <div className="chessboard-placeholder">
          <div className="chessboard">
            {/* Representación simplificada del tablero */}
            <div className="board-position">{analysisData.position}</div>
          </div>
          <div className="board-controls">
            <button>⏮️</button>
            <button>⏪</button>
            <button>▶️</button>
            <button>⏩</button>
            <button>⏭️</button>
          </div>
        </div>
      </div>
    );
  };

  // Renderizar el análisis
  const renderAnalysis = () => {
    return (
      <div className="analysis-panel">
        <div className="evaluation-graph">
          <div className="graph-container">
            <div className="graph-bar" style={{ height: `${50 + analysisData.evaluation * 10}%` }}></div>
          </div>
          <div className="evaluation-value">{analysisData.evaluation}</div>
        </div>
        
        <div className="analysis-details">
          <div className="best-move">
            <h3>Mejor jugada: {analysisData.bestMove}</h3>
          </div>
          
          <div className="coach-explanation">
            <h3>Explicación del entrenador virtual:</h3>
            <p>{analysisData.explanation}</p>
          </div>
          
          <div className="similar-games">
            <h3>Partidas similares:</h3>
            <p>{analysisData.similarGame}</p>
          </div>
          
          <div className="recommended-study">
            <h3>Recomendación de estudio:</h3>
            <p>{analysisData.recommendedStudy}</p>
          </div>
        </div>
      </div>
    );
  };

  // Renderizar la sección de movimientos
  const renderMoves = () => {
    // Movimientos de ejemplo
    const moves = [
      { number: 1, white: "e4", black: "c5" },
      { number: 2, white: "Nf3", black: "?" }
    ];

    return (
      <div className="moves-panel">
        <h3>Movimientos</h3>
        <div className="moves-list">
          {moves.map(move => (
            <div key={move.number} className="move-row">
              <span className="move-number">{move.number}.</span>
              <span className="move-white">{move.white}</span>
              <span className="move-black">{move.black}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="container">
      <div className="header">
        <h1>Análisis y Enseñanza</h1>
      </div>

      <div className="analysis-container">
        <div className="analysis-tabs">
          <div 
            className={`analysis-tab ${activeTab === 'analysis' ? 'active' : ''}`}
            onClick={() => setActiveTab('analysis')}
          >
            Análisis
          </div>
          <div 
            className={`analysis-tab ${activeTab === 'learn' ? 'active' : ''}`}
            onClick={() => setActiveTab('learn')}
          >
            Aprendizaje
          </div>
          <div 
            className={`analysis-tab ${activeTab === 'import' ? 'active' : ''}`}
            onClick={() => setActiveTab('import')}
          >
            Importar PGN
          </div>
        </div>

        <div className="analysis-content">
          <div className="analysis-main">
            {renderChessboard()}
            {renderAnalysis()}
          </div>
          <div className="analysis-sidebar">
            {renderMoves()}
          </div>
        </div>

        <div className="analysis-actions">
          <button className="btn-action">Jugar desde esta posición</button>
          <button className="btn-action">Guardar análisis</button>
          <button className="btn-action">Compartir</button>
        </div>
      </div>

      <div className="footer">
        <p>AjedrezTorns - Análisis y Enseñanza</p>
      </div>
    </div>
  );
};

export default Analysis;