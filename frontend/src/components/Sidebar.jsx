import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/Sidebar.css';

const Sidebar = ({ activeMenu, setActiveMenu }) => {
  const navigate = useNavigate();
  
  const menuItems = [
    { id: 'play', icon: '♟️', label: 'Jugar', path: '/game' },
    { id: 'tournaments', icon: '🏆', label: 'Torneos', path: '/tournaments' },
    { id: 'analyze', icon: '🔎', label: 'Examinar', path: '/analyze' },
    { id: 'learn', icon: '📚', label: 'Aprender', path: '/learn' },
    { id: 'community', icon: '👥', label: 'Comunidad', path: '/community' },
    { id: 'profile', icon: '👤', label: 'Perfil', path: '/profile' }
  ];

  const handleMenuClick = (item) => {
    setActiveMenu(item.id);
    navigate(item.path);
  };
  
  const handleLogout = () => {
    localStorage.removeItem('chessUser');
    navigate('/');
  };

  return (
    <div className="sidebar">
      <div className="logo">
        <h2>Chess Master</h2>
      </div>
      <nav className="menu">
        {menuItems.map(item => (
          <div 
            key={item.id}
            className={`menu-item ${activeMenu === item.id ? 'active' : ''}`}
            onClick={() => handleMenuClick(item)}
          >
            <span className="icon">{item.icon}</span>
            <span className="label">{item.label}</span>
          </div>
        ))}
      </nav>
      
      <div className="logout-section">
        <div className="menu-item" onClick={handleLogout}>
          <span className="icon">🚪</span>
          <span className="label">Cerrar sesión</span>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;