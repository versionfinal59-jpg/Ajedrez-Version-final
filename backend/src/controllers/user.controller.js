import { StatusCodes } from 'http-status-codes';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { supabase } from '../server.js';
import { logger } from '../utils/logger.js';
import config from '../config/config.js';
import { 
  registerSchema, 
  loginSchema, 
  updateProfileSchema, 
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema
} from '../validations/auth.validations.js';

// Generar tokens JWT
const generateTokens = (userId) => {
  const accessToken = jwt.sign(
    { sub: userId },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );
  
  const refreshToken = jwt.sign(
    { sub: userId },
    config.jwt.refreshSecret,
    { expiresIn: config.jwt.refreshExpiresIn }
  );
  
  return { accessToken, refreshToken };
};

// Registrar un nuevo usuario
export const register = async (req, res, next) => {
  try {
    // Validar los datos de entrada
    const { email, username, password } = await registerSchema.parseAsync(req.body);
    
    // Verificar si el correo electrónico ya está registrado
    const { data: existingUser, error: userError } = await supabase
      .from('users')
      .select('id')
      .or(`email.eq.${email},username.eq.${username}`)
      .single();
    
    if (existingUser) {
      return res.status(StatusCodes.CONFLICT).json({
        success: false,
        message: 'El correo electrónico o nombre de usuario ya está en uso',
      });
    }
    
    // Hashear la contraseña
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    // Crear el usuario en Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username,
          full_name: username,
        },
      },
    });
    
    if (authError) {
      logger.error('Error al registrar usuario en Supabase Auth:', authError);
      throw new Error('Error al registrar el usuario');
    }
    
    // Crear el perfil del usuario en la base de datos
    const { error: profileError } = await supabase
      .from('profiles')
      .insert([
        { 
          id: authData.user.id,
          email,
          username,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        },
      ]);
    
    if (profileError) {
      // Revertir la creación del usuario en Auth si falla la creación del perfil
      await supabase.auth.admin.deleteUser(authData.user.id);
      throw new Error('Error al crear el perfil del usuario');
    }
    
    // Generar tokens
    const { accessToken, refreshToken } = generateTokens(authData.user.id);
    
    // Enviar correo de verificación
    const { error: emailError } = await supabase.auth.resend({
      type: 'signup',
      email,
    });
    
    if (emailError) {
      logger.error('Error al enviar el correo de verificación:', emailError);
      // No fallar la solicitud si el correo no se puede enviar
    }
    
    // Responder con éxito
    res.status(StatusCodes.CREATED).json({
      success: true,
      message: 'Usuario registrado exitosamente. Por favor, verifica tu correo electrónico.',
      data: {
        userId: authData.user.id,
        email: authData.user.email,
        username,
        isVerified: false,
      },
      tokens: {
        accessToken,
        refreshToken,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Iniciar sesión
export const login = async (req, res, next) => {
  try {
    // Validar los datos de entrada
    const { email, password } = await loginSchema.parseAsync(req.body);
    
    // Autenticar al usuario con Supabase
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    if (error) {
      if (error.message === 'Invalid login credentials') {
        return res.status(StatusCodes.UNAUTHORIZED).json({
          success: false,
          message: 'Credenciales inválidas',
        });
      }
      throw error;
    }
    
    // Verificar si el correo electrónico está verificado
    if (!data.user.email_confirmed_at) {
      return res.status(StatusCodes.FORBIDDEN).json({
        success: false,
        message: 'Por favor, verifica tu correo electrónico antes de iniciar sesión',
      });
    }
    
    // Generar tokens
    const { accessToken, refreshToken } = generateTokens(data.user.id);
    
    // Obtener el perfil del usuario
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('username, avatar_url, rating_standard, rating_rapid, rating_blitz')
      .eq('id', data.user.id)
      .single();
    
    if (profileError) {
      logger.error('Error al obtener el perfil del usuario:', profileError);
      throw new Error('Error al obtener el perfil del usuario');
    }
    
    // Responder con éxito
    res.status(StatusCodes.OK).json({
      success: true,
      message: 'Inicio de sesión exitoso',
      data: {
        user: {
          id: data.user.id,
          email: data.user.email,
          ...profile,
          isVerified: !!data.user.email_confirmed_at,
        },
      },
      tokens: {
        accessToken,
        refreshToken,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Obtener perfil del usuario actual
export const getProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;
    
    // Obtener el perfil del usuario
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    
    if (error || !profile) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: 'Perfil no encontrado',
      });
    }
    
    // Obtener estadísticas del usuario
    const { count: gamesPlayed } = await supabase
      .from('games')
      .select('*', { count: 'exact', head: true })
      .or(`white_player_id.eq.${userId},black_player_id.eq.${userId}`);
    
    const { count: gamesWon } = await supabase
      .from('games')
      .select('*', { count: 'exact', head: true })
      .eq('winner_id', userId);
    
    // Responder con el perfil y estadísticas
    res.status(StatusCodes.OK).json({
      success: true,
      data: {
        ...profile,
        stats: {
          gamesPlayed: gamesPlayed || 0,
          gamesWon: gamesWon || 0,
          winRate: gamesPlayed ? Math.round((gamesWon / gamesPlayed) * 100) : 0,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// Actualizar perfil del usuario
export const updateProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const updateData = await updateProfileSchema.parseAsync(req.body);
    
    // Actualizar el perfil en la base de datos
    const { data: updatedProfile, error } = await supabase
      .from('profiles')
      .update({
        ...updateData,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId)
      .select()
      .single();
    
    if (error) {
      throw error;
    }
    
    // Actualizar los metadatos del usuario en Auth si es necesario
    if (updateData.firstName || updateData.lastName) {
      const fullName = [updateData.firstName, updateData.lastName].filter(Boolean).join(' ');
      await supabase.auth.updateUser({
        data: { full_name: fullName },
      });
    }
    
    res.status(StatusCodes.OK).json({
      success: true,
      message: 'Perfil actualizado exitosamente',
      data: updatedProfile,
    });
  } catch (error) {
    next(error);
  }
};

// Cambiar contraseña
export const changePassword = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = await changePasswordSchema.parseAsync(req.body);
    
    // Verificar la contraseña actual
    const { data: { user }, error: authError } = await supabase.auth.signInWithPassword({
      email: req.user.email,
      password: currentPassword,
    });
    
    if (authError) {
      return res.status(StatusCodes.UNAUTHORIZED).json({
        success: false,
        message: 'La contraseña actual es incorrecta',
      });
    }
    
    // Actualizar la contraseña
    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    });
    
    if (updateError) {
      throw updateError;
    }
    
    // Cerrar todas las sesiones excepto la actual
    await supabase.auth.admin.signOut(userId, { exceptCurrent: true });
    
    res.status(StatusCodes.OK).json({
      success: true,
      message: 'Contraseña actualizada exitosamente',
    });
  } catch (error) {
    next(error);
  }
};

// Solicitar restablecimiento de contraseña
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = await forgotPasswordSchema.parseAsync(req.body);
    
    // Enviar correo de restablecimiento de contraseña
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${process.env.FRONTEND_URL}/reset-password`,
    });
    
    if (error) {
      // No revelar si el correo existe o no por razones de seguridad
      logger.error('Error al enviar correo de restablecimiento:', error);
    }
    
    // Siempre devolver éxito para no revelar si el correo existe
    res.status(StatusCodes.OK).json({
      success: true,
      message: 'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña',
    });
  } catch (error) {
    next(error);
  }
};

// Restablecer contraseña con token
export const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = await resetPasswordSchema.parseAsync(req.body);
    
    // Verificar el token de restablecimiento
    const { data: { user }, error: tokenError } = await supabase.auth.verifyOtp({
      token_hash: token,
      type: 'recovery',
    });
    
    if (tokenError || !user) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'El enlace de restablecimiento no es válido o ha expirado',
      });
    }
    
    // Actualizar la contraseña
    const { error: updateError } = await supabase.auth.updateUser({
      password,
    });
    
    if (updateError) {
      throw updateError;
    }
    
    // Cerrar todas las sesiones
    await supabase.auth.admin.signOut(user.id);
    
    res.status(StatusCodes.OK).json({
      success: true,
      message: 'Contraseña restablecida exitosamente. Por favor, inicia sesión con tu nueva contraseña.',
    });
  } catch (error) {
    next(error);
  }
};

// Cerrar sesión
export const logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    
    if (refreshToken) {
      // Invalidar el token de actualización
      const { error } = await supabase.auth.signOut(refreshToken);
      
      if (error) {
        logger.error('Error al invalidar el token de actualización:', error);
      }
    }
    
    // Cerrar la sesión actual
    await supabase.auth.signOut();
    
    res.status(StatusCodes.OK).json({
      success: true,
      message: 'Sesión cerrada exitosamente',
    });
  } catch (error) {
    next(error);
  }
};

// Verificar token de autenticación
export const verifyToken = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(StatusCodes.UNAUTHORIZED).json({
        success: false,
        message: 'No se proporcionó un token de autenticación',
      });
    }
    
    // Verificar el token con Supabase
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return res.status(StatusCodes.UNAUTHORIZED).json({
        success: false,
        message: 'Token inválido o expirado',
      });
    }
    
    // Obtener el perfil del usuario
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('username, avatar_url, rating_standard, rating_rapid, rating_blitz')
      .eq('id', user.id)
      .single();
    
    if (profileError) {
      logger.error('Error al obtener el perfil del usuario:', profileError);
      throw new Error('Error al obtener el perfil del usuario');
    }
    
    // Generar un nuevo token de acceso
    const { accessToken } = generateTokens(user.id);
    
    res.status(StatusCodes.OK).json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          ...profile,
          isVerified: !!user.email_confirmed_at,
        },
      },
      tokens: {
        accessToken,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Refrescar token de acceso
export const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'Token de actualización no proporcionado',
      });
    }
    
    // Verificar el token de actualización
    const { data: { user }, error } = await supabase.auth.refreshSession({
      refresh_token: refreshToken,
    });
    
    if (error || !user) {
      return res.status(StatusCodes.UNAUTHORIZED).json({
        success: false,
        message: 'Token de actualización inválido o expirado',
      });
    }
    
    // Generar nuevos tokens
    const newTokens = generateTokens(user.id);
    
    res.status(StatusCodes.OK).json({
      success: true,
      data: {
        userId: user.id,
      },
      tokens: newTokens,
    });
  } catch (error) {
    next(error);
  }
};
