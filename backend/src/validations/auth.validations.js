import { z } from 'zod';

// Esquema para el registro de usuarios
export const registerSchema = z.object({
  email: z.string().email('Correo electrónico no válido').min(5, 'El correo electrónico debe tener al menos 5 caracteres'),
  username: z.string()
    .min(3, 'El nombre de usuario debe tener al menos 3 caracteres')
    .max(30, 'El nombre de usuario no puede tener más de 30 caracteres')
    .regex(
      /^[a-zA-Z0-9_]+$/,
      'El nombre de usuario solo puede contener letras, números y guiones bajos'
    ),
  password: z.string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).+$/,
      'La contraseña debe contener al menos una letra mayúscula, una minúscula, un número y un carácter especial'
    ),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Las contraseñas no coinciden',
  path: ['confirmPassword'],
});

// Esquema para el inicio de sesión
export const loginSchema = z.object({
  email: z.string().email('Correo electrónico no válido'),
  password: z.string().min(1, 'La contraseña es requerida'),
});

// Esquema para la solicitud de restablecimiento de contraseña
export const forgotPasswordSchema = z.object({
  email: z.string().email('Correo electrónico no válido'),
});

// Esquema para el restablecimiento de contraseña
export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'El token es requerido'),
  password: z.string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).+$/,
      'La contraseña debe contener al menos una letra mayúscula, una minúscula, un número y un carácter especial'
    ),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Las contraseñas no coinciden',
  path: ['confirmPassword'],
});

// Esquema para la actualización de perfil
export const updateProfileSchema = z.object({
  firstName: z.string().min(1, 'El nombre es requerido').max(50, 'El nombre no puede tener más de 50 caracteres').optional(),
  lastName: z.string().max(50, 'El apellido no puede tener más de 50 caracteres').optional(),
  bio: z.string().max(500, 'La biografía no puede tener más de 500 caracteres').optional(),
  avatar: z.string().url('URL de avatar no válida').optional().or(z.literal('')),
});

// Esquema para la verificación de correo electrónico
export const verifyEmailSchema = z.object({
  token: z.string().min(1, 'El token de verificación es requerido'),
});

// Esquema para el cambio de contraseña
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'La contraseña actual es requerida'),
  newPassword: z.string()
    .min(8, 'La nueva contraseña debe tener al menos 8 caracteres')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).+$/,
      'La contraseña debe contener al menos una letra mayúscula, una minúscula, un número y un carácter especial'
    ),
  confirmNewPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmNewPassword, {
  message: 'Las contraseñas no coinciden',
  path: ['confirmNewPassword'],
});

// Esquema para la autenticación con proveedores OAuth
export const oAuthSchema = z.object({
  provider: z.enum(['google', 'github', 'facebook']),
  code: z.string().min(1, 'El código de autorización es requerido'),
  redirectUri: z.string().url('URL de redirección no válida'),
});

// Esquema para la validación de tokens de actualización
export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'El token de actualización es requerido'),
});

// Esquema para la validación de tokens de acceso
export const verifyTokenSchema = z.object({
  token: z.string().min(1, 'El token de acceso es requerido'),
});
