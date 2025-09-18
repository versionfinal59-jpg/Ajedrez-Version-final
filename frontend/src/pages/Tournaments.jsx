import React, { useState } from 'react';

const Tournaments = () => {
  const [activeTab, setActiveTab] = useState('active');
  const [selectedTournament, setSelectedTournament] = useState(null);

  // Datos de ejemplo para torneos
  const tournaments = {
    active: [
      {
        id: 1,
        title: 'Liga Semanal - Round Robin',
        format: 'Round Robin',
        players: 8,
        startDate: '2023-06-15',
        endDate: '2023-06-22',
        status: 'En progreso',
        currentRound: 3,
        totalRounds: 7
      },
      {
        id: 2,
        title: 'Torneo Híbrido - Arena + Suizo',
        format: 'Híbrido',
        players: 16,
        startDate: '2023-06-10',
        endDate: '2023-06-25',
        status: 'En progreso',
        currentRound: 2,
        totalRounds: 5
      }
    ],
    upcoming: [
      {
        id: 3,
        title: 'Gran Torneo Mensual',
        format: 'Suizo',
        players: 32,
        startDate: '2023-07-01',
        endDate: '2023-07-15',
        status: 'Inscripciones abiertas'
      }
    ],
    completed: [
      {
        id: 4,
        title: 'Torneo Relámpago',
        format: 'Eliminación directa',
        players: 16,
        startDate: '2023-05-20',
        endDate: '2023-05-21',
        status: 'Completado',
        winner: 'Magnus C.'
      }
    ]
  };

  // Datos de ejemplo para la tabla de clasificación
  const standings = [
    { position: 1, player: 'Jugador 1', points: 5.5, games: 7 },
    { position: 2, player: 'Jugador 2', points: 5.0, games: 7 },
    { position: 3, player: 'Jugador 3', points: 4.5, games: 7 },
    { position: 4, player: 'Jugador 4', points: 4.0, games: 7 },
    { position: 5, player: 'Jugador 5', points: 3.5, games: 7 },
    { position: 6, player: 'Jugador 6', points: 3.0, games: 7 },
    { position: 7, player: 'Jugador 7', points: 2.0, games: 7 },
    { position: 8, player: 'Jugador 8', points: 1.5, games: 7 }
  ];

  // Renderizar la lista de torneos
  const renderTournamentList = () => {
    const currentTournaments = tournaments[activeTab] || [];
    
    return (
      <div className="tournament-list">
        {currentTournaments.map(tournament => (
          <div 
            key={tournament.id} 
            className="tournament-card"
            onClick={() => setSelectedTournament(tournament)}
          >
            <h3 className="tournament-title">{tournament.title}</h3>
            <div className="tournament-info">
              <p><strong>Formato:</strong> {tournament.format}</p>
              <p><strong>Jugadores:</strong> {tournament.players}</p>
              <p><strong>Fechas:</strong> {tournament.startDate} - {tournament.endDate}</p>
              <p><strong>Estado:</strong> {tournament.status}</p>
              {tournament.currentRound && (
                <p><strong>Ronda:</strong> {tournament.currentRound}/{tournament.totalRounds}</p>
              )}
              {tournament.winner && (
                <p><strong>Ganador:</strong> {tournament.winner}</p>
              )}
            </div>
            <div className="tournament-players">
              {Array.from({ length: Math.min(5, tournament.players) }).map((_, i) => (
                <div key={i} className="player-avatar">
                  {String.fromCharCode(65 + i)}
                </div>
              ))}
              {tournament.players > 5 && (
                <div className="player-avatar">+{tournament.players - 5}</div>
              )}
            </div>
            <div className="tournament-action">
              {activeTab === 'upcoming' && (
                <button className="btn-join">Inscribirse</button>
              )}
              {activeTab === 'active' && (
                <button className="btn-join">Ver partidas</button>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  // Renderizar los detalles del torneo seleccionado
  const renderTournamentDetails = () => {
    if (!selectedTournament) return null;

    return (
      <div className="tournament-details">
        <h2>{selectedTournament.title}</h2>
        <div className="tournament-info-detailed">
          <p><strong>Formato:</strong> {selectedTournament.format}</p>
          <p><strong>Jugadores:</strong> {selectedTournament.players}</p>
          <p><strong>Fechas:</strong> {selectedTournament.startDate} - {selectedTournament.endDate}</p>
          <p><strong>Estado:</strong> {selectedTournament.status}</p>
        </div>

        <h3>Clasificación</h3>
        <table className="standings-table">
          <thead>
            <tr>
              <th>Pos</th>
              <th>Jugador</th>
              <th>Puntos</th>
              <th>Partidas</th>
            </tr>
          </thead>
          <tbody>
            {standings.map(player => (
              <tr key={player.position}>
                <td>
                  {player.position <= 3 && (
                    <span className={`medal ${player.position === 1 ? 'gold' : player.position === 2 ? 'silver' : 'bronze'}`}>
                      {player.position === 1 ? '🥇' : player.position === 2 ? '🥈' : '🥉'}
                    </span>
                  )}
                  {player.position}
                </td>
                <td>{player.player}</td>
                <td>{player.points}</td>
                <td>{player.games}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="tournament-actions">
          <button className="btn-join" onClick={() => setSelectedTournament(null)}>
            Volver a la lista
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="container">
      <div className="header">
        <h1>Torneos de Ajedrez</h1>
      </div>

      <div className="tournaments-container">
        {!selectedTournament ? (
          <>
            <div className="tournament-tabs">
              <div 
                className={`tournament-tab ${activeTab === 'active' ? 'active' : ''}`}
                onClick={() => setActiveTab('active')}
              >
                En Curso
              </div>
              <div 
                className={`tournament-tab ${activeTab === 'upcoming' ? 'active' : ''}`}
                onClick={() => setActiveTab('upcoming')}
              >
                Próximos
              </div>
              <div 
                className={`tournament-tab ${activeTab === 'completed' ? 'active' : ''}`}
                onClick={() => setActiveTab('completed')}
              >
                Completados
              </div>
            </div>
            {renderTournamentList()}
          </>
        ) : (
          renderTournamentDetails()
        )}
      </div>

      <div className="footer">
        <p>AjedrezTorns - Torneos de Ajedrez</p>
      </div>
    </div>
  );
};

export default Tournaments;