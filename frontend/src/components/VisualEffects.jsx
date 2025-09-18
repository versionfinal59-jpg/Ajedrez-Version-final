import React, { useEffect, useRef } from 'react';
import '../styles/VisualEffects.css';

// Componente para efectos visuales especiales en los modos de juego
const VisualEffects = ({ effect, position, boardSize, duration = 1000 }) => {
  const effectRef = useRef(null);

  useEffect(() => {
    if (effectRef.current) {
      // Aplicar animación según el tipo de efecto
      effectRef.current.classList.add('effect-active');
      
      // Eliminar la animación después de la duración
      const timer = setTimeout(() => {
        if (effectRef.current) {
          effectRef.current.classList.remove('effect-active');
        }
      }, duration);
      
      return () => clearTimeout(timer);
    }
  }, [effect, duration]);

  // Renderizar diferentes efectos según el tipo
  const renderEffect = () => {
    switch (effect) {
      case 'explosion':
        return (
          <div 
            ref={effectRef}
            className="effect-explosion"
            style={{
              left: `${position.x}%`,
              top: `${position.y}%`
            }}
          >
            <div className="explosion-inner"></div>
          </div>
        );
        
      case 'check':
        return (
          <div 
            ref={effectRef}
            className="effect-check"
            style={{
              left: `${position.x}%`,
              top: `${position.y}%`
            }}
          >
            <div className="check-inner">¡JAQUE!</div>
          </div>
        );
        
      case 'capture':
        return (
          <div 
            ref={effectRef}
            className="effect-capture"
            style={{
              left: `${position.x}%`,
              top: `${position.y}%`
            }}
          >
            <div className="capture-inner"></div>
          </div>
        );
        
      case 'promotion':
        return (
          <div 
            ref={effectRef}
            className="effect-promotion"
            style={{
              left: `${position.x}%`,
              top: `${position.y}%`
            }}
          >
            <div className="promotion-inner">
              <span>♛</span>
            </div>
          </div>
        );
        
      case 'fog':
        // Efecto de niebla para Fog of War
        return (
          <div 
            ref={effectRef}
            className="effect-fog"
            style={{
              width: `${boardSize.width}px`,
              height: `${boardSize.height}px`
            }}
          >
            {/* Generar celdas de niebla */}
            {Array.from({ length: 64 }).map((_, index) => {
              const row = Math.floor(index / 8);
              const col = index % 8;
              
              return (
                <div 
                  key={index}
                  className="fog-cell"
                  style={{
                    left: `${col * 12.5}%`,
                    top: `${row * 12.5}%`,
                    width: '12.5%',
                    height: '12.5%',
                    opacity: Math.random() * 0.7 + 0.3
                  }}
                ></div>
              );
            })}
          </div>
        );
        
      case 'highlight':
        // Efecto de resaltado para casillas especiales
        return (
          <div 
            ref={effectRef}
            className="effect-highlight"
            style={{
              left: `${position.x}%`,
              top: `${position.y}%`
            }}
          ></div>
        );
        
      case 'timer':
        // Efecto de temporizador para modos con presión de tiempo
        return (
          <div 
            ref={effectRef}
            className="effect-timer"
            style={{
              left: `${position.x}%`,
              top: `${position.y}%`
            }}
          >
            <svg viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="45" className="timer-circle" />
            </svg>
          </div>
        );
        
      case 'checkmate':
        // Efecto de jaque mate
        return (
          <div 
            ref={effectRef}
            className="effect-checkmate"
          >
            <div className="checkmate-text">¡JAQUE MATE!</div>
          </div>
        );
        
      case 'draw':
        // Efecto de tablas
        return (
          <div 
            ref={effectRef}
            className="effect-draw"
          >
            <div className="draw-text">TABLAS</div>
          </div>
        );
        
      case 'kingOfTheHill':
        // Efecto para King of the Hill
        return (
          <div 
            ref={effectRef}
            className="effect-king-of-the-hill"
            style={{
              left: `${position.x}%`,
              top: `${position.y}%`
            }}
          >
            <div className="king-of-the-hill-inner"></div>
          </div>
        );
        
      case 'invisiblePiece':
        // Efecto para piezas invisibles
        return (
          <div 
            ref={effectRef}
            className="effect-invisible-piece"
            style={{
              left: `${position.x}%`,
              top: `${position.y}%`
            }}
          >
            <div className="invisible-piece-inner"></div>
          </div>
        );
        
      default:
        return null;
    }
  };

  return (
    <div className="visual-effects-container">
      {renderEffect()}
    </div>
  );
};

// Componente para efectos de partícula
export const ParticleEffect = ({ type, position, count = 20, duration = 1000 }) => {
  const containerRef = useRef(null);
  
  useEffect(() => {
    if (containerRef.current) {
      // Crear partículas
      for (let i = 0; i < count; i++) {
        const particle = document.createElement('div');
        particle.classList.add('particle', `particle-${type}`);
        
        // Posición aleatoria alrededor del punto central
        const angle = Math.random() * Math.PI * 2;
        const distance = Math.random() * 50;
        const x = Math.cos(angle) * distance;
        const y = Math.sin(angle) * distance;
        
        // Velocidad y dirección aleatorias
        const vx = (Math.random() - 0.5) * 2;
        const vy = (Math.random() - 0.5) * 2;
        
        // Tamaño aleatorio
        const size = Math.random() * 10 + 5;
        
        // Aplicar estilos
        particle.style.left = `calc(${position.x}% + ${x}px)`;
        particle.style.top = `calc(${position.y}% + ${y}px)`;
        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;
        
        // Animación
        particle.animate(
          [
            { 
              transform: 'translate(0, 0) scale(1)',
              opacity: 1
            },
            { 
              transform: `translate(${vx * 100}px, ${vy * 100}px) scale(0)`,
              opacity: 0
            }
          ],
          {
            duration: Math.random() * duration + duration / 2,
            easing: 'cubic-bezier(0.4, 0, 0.2, 1)'
          }
        );
        
        // Añadir al contenedor
        containerRef.current.appendChild(particle);
        
        // Eliminar después de la animación
        setTimeout(() => {
          if (containerRef.current && containerRef.current.contains(particle)) {
            containerRef.current.removeChild(particle);
          }
        }, duration * 1.5);
      }
    }
  }, [type, position, count, duration]);
  
  return <div ref={containerRef} className="particle-container"></div>;
};

export default VisualEffects;