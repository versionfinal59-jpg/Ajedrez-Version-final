import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/Welcome.css';

const Welcome = () => {
  const navigate = useNavigate();
  const [view, setView] = useState('welcome'); // welcome, login, register

  const handleLogin = () => {
    setView('login');
  };

  const handleRegister = () => {
    setView('register');
  };

  const handleGuestPlay = () => {
    // Lógica para generar nombre de invitado aleatorio
    const guestId = Math.floor(Math.random() * 10000);
    const guestName = `Invitado${guestId}`;
    
    // Aquí se implementaría la lógica para iniciar sesión como invitado
    // Por ahora, simulamos guardando en localStorage
    localStorage.setItem('chessUser', JSON.stringify({
      username: guestName,
      isGuest: true
    }));
    
    navigate('/game'); // Redirigir a la pantalla principal de juego
  };

  return (
    <div className="welcome-container">
      <div className="chess-background"></div>
      
      {view === 'welcome' && (
        <div className="welcome-content">
          <h1 className="welcome-title">Chess Master</h1>
          <div className="welcome-buttons">
            <button className="btn btn-login" onClick={handleLogin}>
              Iniciar sesión
            </button>
            <button className="btn btn-register" onClick={handleRegister}>
              Registrarse
            </button>
            <button className="btn btn-guest" onClick={handleGuestPlay}>
              Jugar como invitado
            </button>
          </div>
        </div>
      )}
      
      {view === 'login' && <LoginForm setView={setView} navigate={navigate} />}
      {view === 'register' && <RegisterForm setView={setView} navigate={navigate} />}
    </div>
  );
};

const LoginForm = ({ setView, navigate }) => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Validación básica
    const newErrors = {};
    if (!formData.email) newErrors.email = 'El correo electrónico es obligatorio';
    if (!formData.password) newErrors.password = 'La contraseña es obligatoria';
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    
    // Aquí iría la lógica de autenticación real
    // Por ahora, simulamos un inicio de sesión exitoso
    localStorage.setItem('chessUser', JSON.stringify({
      username: 'Usuario',
      email: formData.email,
      isGuest: false
    }));
    
    navigate('/game');
  };

  const handleGuestPlay = () => {
    setView('welcome');
    // Usar el método del componente padre
    const guestId = Math.floor(Math.random() * 10000);
    const guestName = `Invitado${guestId}`;
    
    localStorage.setItem('chessUser', JSON.stringify({
      username: guestName,
      isGuest: true
    }));
    
    navigate('/game');
  };

  return (
    <div className="auth-form-container">
      <h2 className="form-title">Iniciar sesión</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="email">Correo electrónico</label>
          <input
            type="email"
            id="email"
            name="email"
            className="form-input"
            value={formData.email}
            onChange={handleChange}
          />
          {errors.email && <div className="form-error">{errors.email}</div>}
        </div>
        
        <div className="form-group">
          <label className="form-label" htmlFor="password">Contraseña</label>
          <input
            type="password"
            id="password"
            name="password"
            className="form-input"
            value={formData.password}
            onChange={handleChange}
          />
          {errors.password && <div className="form-error">{errors.password}</div>}
        </div>
        
        <button type="submit" className="btn btn-login">
          Entrar
        </button>
      </form>
      
      <div style={{ marginTop: '1rem', textAlign: 'center' }}>
        <a href="#" className="form-link">¿Olvidaste tu contraseña?</a>
      </div>
      
      <div style={{ marginTop: '1.5rem' }}>
        <button className="btn btn-guest" onClick={handleGuestPlay}>
          Jugar como invitado
        </button>
      </div>
      
      <div style={{ marginTop: '1rem', textAlign: 'center' }}>
        <span>¿No tienes cuenta? </span>
        <a href="#" className="form-link" onClick={() => setView('register')}>
          Regístrate
        </a>
      </div>
    </div>
  );
};

const RegisterForm = ({ setView, navigate }) => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
    
    // Validación en tiempo real
    if (name === 'username' && value.length < 3) {
      setErrors(prev => ({
        ...prev,
        username: 'El nombre de usuario debe tener al menos 3 caracteres'
      }));
    } else if (name === 'username') {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.username;
        return newErrors;
      });
    }
    
    if (name === 'password' && value.length < 8) {
      setErrors(prev => ({
        ...prev,
        password: 'La contraseña debe tener al menos 8 caracteres'
      }));
    } else if (name === 'password') {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.password;
        return newErrors;
      });
    }
    
    if (name === 'confirmPassword' && value !== formData.password) {
      setErrors(prev => ({
        ...prev,
        confirmPassword: 'Las contraseñas no coinciden'
      }));
    } else if (name === 'confirmPassword') {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.confirmPassword;
        return newErrors;
      });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Validación completa
    const newErrors = {};
    if (!formData.username) newErrors.username = 'El nombre de usuario es obligatorio';
    if (!formData.email) newErrors.email = 'El correo electrónico es obligatorio';
    if (!formData.password) newErrors.password = 'La contraseña es obligatoria';
    if (formData.password.length < 8) newErrors.password = 'La contraseña debe tener al menos 8 caracteres';
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Las contraseñas no coinciden';
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    
    // Aquí iría la lógica de registro real
    // Por ahora, simulamos un registro exitoso
    localStorage.setItem('chessUser', JSON.stringify({
      username: formData.username,
      email: formData.email,
      isGuest: false
    }));
    
    navigate('/game');
  };

  return (
    <div className="auth-form-container">
      <h2 className="form-title">Crear cuenta</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="username">Nombre de usuario</label>
          <input
            type="text"
            id="username"
            name="username"
            className="form-input"
            value={formData.username}
            onChange={handleChange}
          />
          {errors.username && <div className="form-error">{errors.username}</div>}
          <div className="form-help">Tu nombre de usuario será público en partidas y torneos.</div>
        </div>
        
        <div className="form-group">
          <label className="form-label" htmlFor="email">Correo electrónico</label>
          <input
            type="email"
            id="email"
            name="email"
            className="form-input"
            value={formData.email}
            onChange={handleChange}
          />
          {errors.email && <div className="form-error">{errors.email}</div>}
        </div>
        
        <div className="form-group">
          <label className="form-label" htmlFor="password">Contraseña</label>
          <input
            type="password"
            id="password"
            name="password"
            className="form-input"
            value={formData.password}
            onChange={handleChange}
          />
          {errors.password && <div className="form-error">{errors.password}</div>}
          <div className="form-help">Mínimo 8 caracteres.</div>
        </div>
        
        <div className="form-group">
          <label className="form-label" htmlFor="confirmPassword">Confirmar contraseña</label>
          <input
            type="password"
            id="confirmPassword"
            name="confirmPassword"
            className="form-input"
            value={formData.confirmPassword}
            onChange={handleChange}
          />
          {errors.confirmPassword && <div className="form-error">{errors.confirmPassword}</div>}
        </div>
        
        <button type="submit" className="btn btn-register">
          Registrarme
        </button>
      </form>
      
      <div style={{ marginTop: '1rem', textAlign: 'center' }}>
        <span>¿Ya tienes cuenta? </span>
        <a href="#" className="form-link" onClick={() => setView('login')}>
          Inicia sesión
        </a>
      </div>
    </div>
  );
};

export default Welcome;