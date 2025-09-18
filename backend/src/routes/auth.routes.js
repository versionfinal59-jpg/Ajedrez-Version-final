import { Router } from 'express';
import { validate } from '../middleware/validation.middleware.js';
import { rateLimiter } from '../middleware/auth.middleware.js';
import * as authController from '../controllers/user.controller.js';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  refreshTokenSchema,
  verifyTokenSchema,
} from '../validations/auth.validations.js';

const router = Router();

// Limitar el número de intentos de registro e inicio de sesión
const authLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 10, // 10 intentos por ventana
  message: 'Demasiados intentos desde esta IP, por favor inténtalo de nuevo más tarde',
});

// Ruta de registro de usuario
router.post(
  '/register',
  authLimiter,
  validate(registerSchema),
  authController.register
);

// Ruta de inicio de sesión
router.post(
  '/login',
  authLimiter,
  validate(loginSchema),
  authController.login
);

// Ruta para solicitar restablecimiento de contraseña
router.post(
  '/forgot-password',
  validate(forgotPasswordSchema),
  authController.forgotPassword
);

// Ruta para restablecer la contraseña con token
router.post(
  '/reset-password',
  validate(resetPasswordSchema),
  authController.resetPassword
);

// Ruta para verificar token de autenticación
router.post(
  '/verify-token',
  validate(verifyTokenSchema),
  authController.verifyToken
);

// Ruta para refrescar token de acceso
router.post(
  '/refresh-token',
  validate(refreshTokenSchema),
  authController.refreshToken
);

// Ruta para autenticación con proveedores OAuth
router.get('/:provider', (req, res) => {
  const { provider } = req.params;
  const { redirectTo = '/' } = req.query;
  
  // Validar proveedor
  if (!['google', 'github', 'facebook'].includes(provider)) {
    return res.status(400).json({
      success: false,
      message: 'Proveedor OAuth no soportado',
    });
  }
  
  // Redirigir al proveedor OAuth
  const url = `${process.env.SUPABASE_URL}/auth/v1/authorize?provider=${provider}`;
  res.redirect(url);
});

// Ruta de callback para OAuth
router.get('/:provider/callback', async (req, res) => {
  const { provider } = req.params;
  const { code } = req.query;
  
  if (!code) {
    return res.status(400).json({
      success: false,
      message: 'Código de autorización no proporcionado',
    });
  }
  
  try {
    // Intercambiar el código por un token de acceso
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    
    if (error) throw error;
    
    // Redirigir al frontend con los tokens
    const redirectUrl = new URL(process.env.FRONTEND_URL || 'http://localhost:3000');
    redirectUrl.searchParams.set('access_token', data.session.access_token);
    redirectUrl.searchParams.set('refresh_token', data.session.refresh_token);
    
    res.redirect(redirectUrl.toString());
  } catch (error) {
    logger.error('Error en la autenticación OAuth:', error);
    
    // Redirigir a la página de error de autenticación
    const errorUrl = new URL(`${process.env.FRONTEND_URL}/auth/error`);
    errorUrl.searchParams.set('error', 'oauth_failed');
    res.redirect(errorUrl.toString());
  }
});

export default router;
