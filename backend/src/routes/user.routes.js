import { Router } from 'express';
import { authenticateJWT, authorize } from '../middleware/auth.middleware.js';
import { validate, validateBody } from '../middleware/validation.middleware.js';
import * as userController from '../controllers/user.controller.js';
import {
  updateProfileSchema,
  changePasswordSchema,
  verifyEmailSchema,
} from '../validations/auth.validations.js';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticateJWT);

// Obtener perfil del usuario actual
router.get('/me', userController.getProfile);

// Actualizar perfil del usuario actual
router.put(
  '/me',
  validateBody(updateProfileSchema),
  userController.updateProfile
);

// Cambiar contraseña
router.post(
  '/me/change-password',
  validateBody(changePasswordSchema),
  userController.changePassword
);

// Verificar correo electrónico
router.post(
  '/verify-email',
  validateBody(verifyEmailSchema),
  userController.verifyEmail
);

// Reenviar correo de verificación
router.post('/resend-verification', userController.resendVerification);

// Cerrar sesión
router.post('/logout', userController.logout);

// Rutas de administración (solo para administradores)
router.use(authorize(['admin']));

// Obtener todos los usuarios (solo administradores)
router.get('/', userController.getAllUsers);

// Obtener usuario por ID (solo administradores)
router.get('/:id', userController.getUserById);

// Actualizar usuario (solo administradores)
router.put('/:id', userController.updateUser);

// Eliminar usuario (solo administradores)
router.delete('/:id', userController.deleteUser);

// Desactivar/activar usuario (solo administradores)
router.patch('/:id/toggle-active', userController.toggleUserActive);

export default router;
