import { Pool } from 'pg';
import { logger } from '../utils/logger.js';
import config from '../config/config.js';

// Configuración de la conexión a la base de datos
const pool = new Pool({
  connectionString: config.db.url,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  max: 20, // Número máximo de clientes en el pool
  idleTimeoutMillis: 30000, // Tiempo en ms que un cliente puede estar inactivo en el pool
  connectionTimeoutMillis: 2000, // Tiempo máximo para intentar conectar
});

// Manejar eventos de error
pool.on('error', (err) => {
  logger.error('Error inesperado en el cliente de base de datos', err);
  process.exit(-1);
});

// Probar la conexión a la base de datos
const testConnection = async () => {
  try {
    const client = await pool.connect();
    logger.info('Conexión exitosa a la base de datos PostgreSQL');
    client.release();
    return true;
  } catch (error) {
    logger.error('Error al conectar a la base de datos:', error);
    return false;
  }
};

// Ejecutar una consulta SQL con parámetros
const query = async (text, params) => {
  const start = Date.now();
  
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    
    logger.debug('Consulta ejecutada', {
      text,
      duration: `${duration}ms`,
      rows: res.rowCount,
    });
    
    return res;
  } catch (error) {
    logger.error('Error en la consulta SQL:', {
      error: error.message,
      query: text,
      params,
    });
    throw error;
  }
};

// Obtener un cliente del pool para transacciones
const getClient = async () => {
  const client = await pool.connect();
  
  const query = client.query;
  const release = client.release;
  
  // Establecer un tiempo de espera para las consultas
  const timeout = setTimeout(() => {
    logger.error('Un cliente ha estado inactivo por más de 5 segundos');
    logger.error(`Última consulta ejecutada: ${client.lastQuery}`);
  }, 5000);
  
  // Monitorear la última consulta ejecutada
  client.query = (...args) => {
    client.lastQuery = args;
    return query.apply(client, args);
  };
  
  // Sobrescribir el método de liberación para limpiar el tiempo de espera
  client.release = () => {
    clearTimeout(timeout);
    client.query = query;
    client.release = release;
    return release.apply(client);
  };
  
  return client;
};

// Ejecutar una transacción
const transaction = async (callback) => {
  const client = await getClient();
  
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Error en la transacción:', error);
    throw error;
  } finally {
    client.release();
  }
};

export { pool, query, getClient, transaction, testConnection };

// Inicialización de la base de datos
const initializeDatabase = async () => {
  try {
    // Crear tablas si no existen
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        username VARCHAR(50) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        is_verified BOOLEAN DEFAULT false,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE TABLE IF NOT EXISTS profiles (
        user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        first_name VARCHAR(50),
        last_name VARCHAR(50),
        avatar_url TEXT,
        bio TEXT,
        rating_standard INT DEFAULT 1200,
        rating_rapid INT DEFAULT 1200,
        rating_blitz INT DEFAULT 1200,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE TABLE IF NOT EXISTS games (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        white_player_id UUID REFERENCES users(id) ON DELETE SET NULL,
        black_player_id UUID REFERENCES users(id) ON DELETE SET NULL,
        winner_id UUID REFERENCES users(id) ON DELETE SET NULL,
        game_type VARCHAR(20) NOT NULL,
        time_control INT, -- en segundos
        increment INT, -- incremento en segundos
        pgn TEXT,
        fen TEXT,
        status VARCHAR(20) DEFAULT 'in_progress', -- in_progress, draw, white_wins, black_wins, abandoned
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        ended_at TIMESTAMP WITH TIME ZONE,
        result VARCHAR(10)
      );
      
      CREATE TABLE IF NOT EXISTS moves (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        game_id UUID REFERENCES games(id) ON DELETE CASCADE,
        player_id UUID REFERENCES users(id) ON DELETE SET NULL,
        move_number INT NOT NULL,
        move_san VARCHAR(10) NOT NULL,
        move_uci VARCHAR(10) NOT NULL,
        fen_before TEXT NOT NULL,
        fen_after TEXT NOT NULL,
        time_spent INT, -- en milisegundos
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE TABLE IF NOT EXISTS tournaments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(100) NOT NULL,
        description TEXT,
        start_date TIMESTAMP WITH TIME ZONE NOT NULL,
        end_date TIMESTAMP WITH TIME ZONE,
        max_players INT,
        time_control INT, -- en segundos
        increment INT, -- incremento en segundos
        status VARCHAR(20) DEFAULT 'upcoming', -- upcoming, ongoing, completed, cancelled
        created_by UUID REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE TABLE IF NOT EXISTS tournament_players (
        tournament_id UUID REFERENCES tournaments(id) ON DELETE CASCADE,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        status VARCHAR(20) DEFAULT 'registered', -- registered, checked_in, eliminated
        seed INT,
        final_rank INT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (tournament_id, user_id)
      );
    `);
    
    logger.info('Base de datos inicializada correctamente');
  } catch (error) {
    logger.error('Error al inicializar la base de datos:', error);
    throw error;
  }
};

// Ejecutar la inicialización al cargar el módulo
if (process.env.NODE_ENV !== 'test') {
  initializeDatabase().catch(error => {
    logger.error('Error fatal durante la inicialización de la base de datos:', error);
    process.exit(1);
  });
}
