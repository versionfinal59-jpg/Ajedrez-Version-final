import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import GameModesList from '../pages/GameModesList';
import Tournaments from '../pages/Tournaments';
import Analysis from '../pages/Analysis';
import History from '../pages/History';
import Welcome from '../pages/Welcome';
import UserProfile from '../pages/UserProfile';
import '../styles/App.css';

const MainLayout = ({ children }) => {
  const [activeMenu, setActiveMenu] = useState('play');
  
  return (
    <div className="app">
      <Sidebar activeMenu={activeMenu} setActiveMenu={setActiveMenu} />
      <div className="main-content">
        {children}
      </div>
    </div>
  );
};

const App = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  
  useEffect(() => {
    // Verificar si hay un usuario en localStorage
    const user = localStorage.getItem('chessUser');
    if (user) {
      setIsAuthenticated(true);
    }
  }, []);
  
  // Función para renderizar rutas protegidas
  const ProtectedRoute = ({ children }) => {
    if (!isAuthenticated) {
      return <Navigate to="/" />;
    }
    return children;
  };

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Welcome />} />
        
        <Route path="/game" element={
          <ProtectedRoute>
            <MainLayout>
              <GameModesList />
            </MainLayout>
          </ProtectedRoute>
        } />
        
        <Route path="/tournaments" element={
          <ProtectedRoute>
            <MainLayout>
              <Tournaments />
            </MainLayout>
          </ProtectedRoute>
        } />
        
        <Route path="/analyze" element={
          <ProtectedRoute>
            <MainLayout>
              <Analysis />
            </MainLayout>
          </ProtectedRoute>
        } />
        
        <Route path="/learn" element={
          <ProtectedRoute>
            <MainLayout>
              <History />
            </MainLayout>
          </ProtectedRoute>
        } />
        
        <Route path="/profile" element={
          <ProtectedRoute>
            <MainLayout>
              <UserProfile />
            </MainLayout>
          </ProtectedRoute>
        } />
      </Routes>
    </Router>
  );
};

export default App;