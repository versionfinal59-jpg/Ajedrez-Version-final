import { Router } from 'express';
import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import gameRoutes from './game.routes.js';
import tournamentRoutes from './tournament.routes.js';
import { authenticateJWT } from '../middleware/auth.middleware.js';

const router = Router();

// Ruta de verificación de estado del servidor
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Servidor funcionando correctamente',
    timestamp: new Date().toISOString(),
  });
});

// Rutas de autenticación (públicas)
router.use('/auth', authRoutes);

// Middleware de autenticación para rutas protegidas
router.use(authenticateJWT);

// Rutas protegidas
router.use('/users', userRoutes);
router.use('/games', gameRoutes);
router.use('/tournaments', tournamentRoutes);

// Ruta de 404 para rutas no encontradas
router.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Ruta no encontrada',
  });
});

export default router;
