/**
 * Middleware para validar los datos de entrada de las solicitudes HTTP
 * utilizando esquemas de Zod.
 * 
 * @param {z.ZodSchema} schema - Esquema de Zod para validar los datos
 * @returns {Function} Middleware de Express
 */
export const validate = (schema) => {
  return async (req, res, next) => {
    try {
      // Validar los datos de la solicitud según el esquema proporcionado
      const validatedData = await schema.safeParseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });

      // Si hay errores de validación, devolver una respuesta de error
      if (!validatedData.success) {
        const errors = validatedData.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        }));

        return res.status(400).json({
          success: false,
          message: 'Error de validación',
          errors,
        });
      }

      // Reemplazar los datos de la solicitud con los datos validados
      req.validatedData = validatedData.data;
      
      // Continuar con el siguiente middleware
      next();
    } catch (error) {
      // Manejar errores inesperados
      next(error);
    }
  };
};

/**
 * Middleware para validar el tipo de contenido de la solicitud
 * 
 * @param {string[]} types - Tipos MIME aceptados (ej. ['application/json'])
 * @returns {Function} Middleware de Express
 */
export const validateContentType = (types = ['application/json']) => {
  return (req, res, next) => {
    const contentType = req.headers['content-type'];
    
    if (!contentType || !types.includes(contentType.split(';')[0])) {
      return res.status(415).json({
        success: false,
        message: `Tipo de contenido no soportado. Se esperaba: ${types.join(', ')}`,
      });
    }
    
    next();
  };
};

/**
 * Middleware para validar parámetros de consulta
 * 
 * @param {z.ZodSchema} schema - Esquema de Zod para validar los parámetros de consulta
 * @returns {Function} Middleware de Express
 */
export const validateQuery = (schema) => {
  return validate(z.object({ query: schema }));
};

/**
 * Middleware para validar el cuerpo de la solicitud
 * 
 * @param {z.ZodSchema} schema - Esquema de Zod para validar el cuerpo de la solicitud
 * @returns {Function} Middleware de Express
 */
export const validateBody = (schema) => {
  return validate(z.object({ body: schema }));
};

/**
 * Middleware para validar parámetros de ruta
 * 
 * @param {z.ZodSchema} schema - Esquema de Zod para validar los parámetros de ruta
 * @returns {Function} Middleware de Express
 */
export const validateParams = (schema) => {
  return validate(z.object({ params: schema }));
};

/**
 * Middleware para validar archivos subidos
 * 
 * @param {object} options - Opciones de validación
 * @param {string[]} options.allowedTypes - Tipos MIME permitidos
 * @param {number} options.maxSize - Tamaño máximo del archivo en bytes
 * @param {number} options.maxFiles - Número máximo de archivos permitidos
 * @returns {Function} Middleware de Express
 */
export const validateFileUpload = (options = {}) => {
  const {
    allowedTypes = ['image/jpeg', 'image/png', 'image/gif'],
    maxSize = 5 * 1024 * 1024, // 5MB por defecto
    maxFiles = 1,
  } = options;

  return (req, res, next) => {
    try {
      // Verificar si hay archivos en la solicitud
      if (!req.files || Object.keys(req.files).length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No se han subido archivos',
        });
      }

      const files = Array.isArray(req.files) ? req.files : Object.values(req.files).flat();
      
      // Verificar el número de archivos
      if (files.length > maxFiles) {
        return res.status(400).json({
          success: false,
          message: `Se permiten como máximo ${maxFiles} archivo(s)`,
        });
      }

      // Validar cada archivo
      for (const file of files) {
        // Verificar el tipo de archivo
        if (!allowedTypes.includes(file.mimetype)) {
          return res.status(400).json({
            success: false,
            message: `Tipo de archivo no permitido: ${file.originalname}. Tipos permitidos: ${allowedTypes.join(', ')}`,
          });
        }

        // Verificar el tamaño del archivo
        if (file.size > maxSize) {
          return res.status(400).json({
            success: false,
            message: `El archivo ${file.originalname} excede el tamaño máximo permitido de ${maxSize / (1024 * 1024)}MB`,
          });
        }
      }

      // Si todo está bien, continuar
      next();
    } catch (error) {
      next(error);
    }
  };
};
