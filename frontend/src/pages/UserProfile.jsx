import React, { useState, useEffect } from 'react';
import '../styles/Welcome.css';

const UserProfile = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulamos obtener datos del usuario
    const userData = JSON.parse(localStorage.getItem('chessUser')) || {};
    
    // En una implementación real, aquí se haría una petición al backend
    setTimeout(() => {
      setUser({
        ...userData,
        rating: 1200,
        games: {
          total: 24,
          won: 15,
          lost: 7,
          draw: 2
        },
        medals: [
          { id: 1, name: 'Primera Victoria', icon: '🏆' },
          { id: 2, name: 'Estratega', icon: '🧠' },
          { id: 3, name: 'Defensor', icon: '🛡️' },
          { id: 4, name: 'Atacante', icon: '⚔️' },
        ]
      });
      setLoading(false);
    }, 500);
  }, []);

  if (loading) {
    return <div className="profile-container">Cargando perfil...</div>;
  }

  if (!user) {
    return <div className="profile-container">Usuario no encontrado</div>;
  }

  return (
    <div className="profile-container">
      <div className="profile-header">
        <div className="profile-avatar">
          {user.username ? user.username.charAt(0).toUpperCase() : '?'}
        </div>
        <div className="profile-info">
          <h2 className="profile-name">{user.username}</h2>
          {user.email && <div className="profile-email">{user.email}</div>}
          <div className="profile-rating">Rating: {user.rating}</div>
        </div>
      </div>

      <div className="profile-stats">
        <div className="stat-card">
          <div className="stat-title">Partidas jugadas</div>
          <div className="stat-value">{user.games.total}</div>
        </div>
        <div className="stat-card">
          <div className="stat-title">Victorias</div>
          <div className="stat-value">{user.games.won}</div>
        </div>
        <div className="stat-card">
          <div className="stat-title">Derrotas</div>
          <div className="stat-value">{user.games.lost}</div>
        </div>
        <div className="stat-card">
          <div className="stat-title">Tablas</div>
          <div className="stat-value">{user.games.draw}</div>
        </div>
      </div>

      <div className="profile-medals">
        <h3 className="medals-title">Logros y Medallas</h3>
        <div className="medals-grid">
          {user.medals.map(medal => (
            <div className="medal" key={medal.id}>
              <div className="medal-icon">{medal.icon}</div>
              <div className="medal-name">{medal.name}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="profile-actions">
        <button className="btn btn-secondary">Cambiar contraseña</button>
        <button className="btn btn-secondary">Editar nombre de usuario</button>
      </div>
    </div>
  );
};

export default UserProfile;