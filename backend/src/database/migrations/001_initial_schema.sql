-- Migración inicial para AjedrezTorns
-- Crea las tablas necesarias para la aplicación

-- Tabla de usuarios
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  is_verified BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  last_login TIMESTAMP WITH TIME ZONE,
  role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'moderator', 'admin')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de perfiles de usuario
CREATE TABLE IF NOT EXISTS profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  first_name VARCHAR(50),
  last_name VARCHAR(50),
  avatar_url TEXT,
  bio TEXT,
  country VARCHAR(2),
  title VARCHAR(10) CHECK (title IN ('GM', 'IM', 'FM', 'CM', 'WGM', 'WIM', 'WFM', 'WCM', 'NM', 'WNM')),
  rating_standard INT DEFAULT 1200,
  rating_rapid INT DEFAULT 1200,
  rating_blitz INT DEFAULT 1200,
  rating_bullet INT DEFAULT 1200,
  rating_custom INT DEFAULT 1200,
  games_played INT DEFAULT 0,
  games_won INT DEFAULT 0,
  games_drawn INT DEFAULT 0,
  games_lost INT DEFAULT 0,
  total_time_played INT DEFAULT 0, -- in seconds
  highest_rating INT DEFAULT 1200,
  achievements_unlocked INT DEFAULT 0,
  current_streak INT DEFAULT 0,
  best_streak INT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de logros
CREATE TABLE IF NOT EXISTS achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  icon_url TEXT,
  points INT DEFAULT 10,
  rarity VARCHAR(20) DEFAULT 'common' CHECK (rarity IN ('common', 'uncommon', 'rare', 'epic', 'legendary')),
  category VARCHAR(50),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de logros desbloqueados por usuarios
CREATE TABLE IF NOT EXISTS user_achievements (
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  achievement_id UUID REFERENCES achievements(id) ON DELETE CASCADE,
  unlocked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (user_id, achievement_id)
);

-- Tabla de configuraciones de modos de juego
CREATE TABLE IF NOT EXISTS game_modes (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  category VARCHAR(50) NOT NULL,
  time_control INT, -- in seconds
  increment INT, -- in seconds
  is_timed BOOLEAN DEFAULT TRUE,
  is_rated BOOLEAN DEFAULT TRUE,
  min_players INT DEFAULT 1,
  max_players INT DEFAULT 2,
  board_config JSONB, -- Custom board configuration
  rules_config JSONB, -- Custom rules configuration
  icon VARCHAR(50),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de configuraciones de IA
CREATE TABLE IF NOT EXISTS ai_configs (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  difficulty INT CHECK (difficulty BETWEEN 1 AND 10),
  style VARCHAR(50) NOT NULL,
  config JSONB, -- AI-specific configuration
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de estadísticas de modos de juego
CREATE TABLE IF NOT EXISTS user_game_mode_stats (
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  game_mode_id VARCHAR(50) REFERENCES game_modes(id) ON DELETE CASCADE,
  games_played INT DEFAULT 0,
  games_won INT DEFAULT 0,
  games_drawn INT DEFAULT 0,
  games_lost INT DEFAULT 0,
  highest_rating INT DEFAULT 1000,
  current_rating INT DEFAULT 1000,
  best_win_streak INT DEFAULT 0,
  current_win_streak INT DEFAULT 0,
  total_time_played INT DEFAULT 0, -- in seconds
  last_played TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (user_id, game_mode_id)
);

-- Tabla de partidas contra IA
CREATE TABLE IF NOT EXISTS ai_games (
  game_id UUID PRIMARY KEY REFERENCES games(id) ON DELETE CASCADE,
  ai_config_id VARCHAR(50) REFERENCES ai_configs(id) ON DELETE SET NULL,
  ai_difficulty INT,
  ai_color VARCHAR(5) CHECK (ai_color IN ('white', 'black')),
  user_rating_change INT,
  ai_rating_change INT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de sesiones de usuario
CREATE TABLE IF NOT EXISTS user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  refresh_token VARCHAR(255) NOT NULL,
  user_agent TEXT,
  ip_address INET,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de partidas
CREATE TABLE IF NOT EXISTS games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  white_player_id UUID REFERENCES users(id) ON DELETE SET NULL,
  black_player_id UUID REFERENCES users(id) ON DELETE SET NULL,
  winner_id UUID REFERENCES users(id) ON DELETE SET NULL,
  game_type VARCHAR(20) NOT NULL,
  time_control INT, -- en segundos
  increment INT, -- incremento en segundos
  pgn TEXT,
  fen TEXT DEFAULT 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  status VARCHAR(20) DEFAULT 'waiting' CHECK (status IN ('waiting', 'in_progress', 'draw', 'white_wins', 'black_wins', 'abandoned')),
  result VARCHAR(20),
  is_private BOOLEAN DEFAULT FALSE,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Tabla de movimientos
CREATE TABLE IF NOT EXISTS moves (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  player_id UUID REFERENCES users(id) ON DELETE SET NULL,
  move_number INT NOT NULL,
  move_san VARCHAR(10) NOT NULL,
  move_uci VARCHAR(10) NOT NULL,
  fen_before TEXT NOT NULL,
  fen_after TEXT NOT NULL,
  time_spent INT, -- en milisegundos
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de torneos
CREATE TABLE IF NOT EXISTS tournaments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  start_date TIMESTAMP WITH TIME ZONE NOT NULL,
  end_date TIMESTAMP WITH TIME ZONE,
  max_players INT NOT NULL,
  time_control INT NOT NULL, -- en segundos
  increment INT NOT NULL, -- incremento en segundos
  game_type VARCHAR(20) NOT NULL CHECK (game_type IN ('swiss', 'round_robin', 'single_elimination', 'double_elimination')),
  status VARCHAR(20) DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'registration', 'in_progress', 'completed', 'cancelled')),
  is_private BOOLEAN DEFAULT FALSE,
  password_hash VARCHAR(255),
  current_round INT DEFAULT 0,
  total_rounds INT,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Tabla de jugadores de torneo
CREATE TABLE IF NOT EXISTS tournament_players (
  tournament_id UUID NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) DEFAULT 'registered' CHECK (status IN ('registered', 'checked_in', 'withdrawn', 'banned')),
  seed INT,
  score DECIMAL(5, 1) DEFAULT 0,
  tiebreak1 DECIMAL(10, 2) DEFAULT 0, -- Buchholz
  tiebreak2 DECIMAL(10, 2) DEFAULT 0, -- Sonneborn-Berger
  tiebreak3 DECIMAL(10, 2) DEFAULT 0, -- Directo
  tiebreak4 DECIMAL(10, 2) DEFAULT 0, -- Promedio de oponentes
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (tournament_id, user_id)
);

-- Tabla de partidas de torneo
CREATE TABLE IF NOT EXISTS tournament_games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  round INT NOT NULL,
  board_number INT,
  white_player_id UUID REFERENCES users(id) ON DELETE SET NULL,
  black_player_id UUID REFERENCES users(id) ON DELETE SET NULL,
  game_id UUID REFERENCES games(id) ON DELETE SET NULL,
  status VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'in_progress', 'completed', 'bye', 'forfeit')),
  result VARCHAR(10),
  white_score DECIMAL(3, 1) DEFAULT 0,
  black_score DECIMAL(3, 1) DEFAULT 0,
  scheduled_time TIMESTAMP WITH TIME ZONE,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de notificaciones
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(100) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  read_at TIMESTAMP WITH TIME ZONE
);

-- Tabla de mensajes de chat
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  channel_type VARCHAR(20) NOT NULL CHECK (channel_type IN ('global', 'game', 'tournament')),
  channel_id UUID,
  message TEXT NOT NULL,
  is_system BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de amigos
CREATE TABLE IF NOT EXISTS friendships (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  friend_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'blocked')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (user_id, friend_id)
);

-- Tabla de solicitudes de amistad
CREATE TABLE IF NOT EXISTS friend_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(from_user_id, to_user_id)
);

-- Tabla de análisis de partidas
CREATE TABLE IF NOT EXISTS game_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  analyzed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  accuracy_white DECIMAL(5, 2),
  accuracy_black DECIMAL(5, 2),
  blunders_white INT DEFAULT 0,
  blunders_black INT DEFAULT 0,
  mistakes_white INT DEFAULT 0,
  mistakes_black INT DEFAULT 0,
  inaccuracies_white INT DEFAULT 0,
  inaccuracies_black INT DEFAULT 0,
  analysis_pgn TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de historial de rating
CREATE TABLE IF NOT EXISTS rating_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game_id UUID REFERENCES games(id) ON DELETE SET NULL,
  rating_type VARCHAR(20) NOT NULL CHECK (rating_type IN ('standard', 'rapid', 'blitz')),
  rating_before INT NOT NULL,
  rating_after INT NOT NULL,
  rating_change INT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para mejorar el rendimiento
CREATE INDEX IF NOT EXISTS idx_games_white_player_id ON games(white_player_id);
CREATE INDEX IF NOT EXISTS idx_games_black_player_id ON games(black_player_id);
CREATE INDEX IF NOT EXISTS idx_games_status ON games(status);
CREATE INDEX IF NOT EXISTS idx_moves_game_id ON moves(game_id);
CREATE INDEX IF NOT EXISTS idx_tournament_players_tournament_id ON tournament_players(tournament_id);
CREATE INDEX IF NOT EXISTS idx_tournament_players_user_id ON tournament_players(user_id);
CREATE INDEX IF NOT EXISTS idx_tournament_games_tournament_id ON tournament_games(tournament_id);
CREATE INDEX IF NOT EXISTS idx_tournament_games_round ON tournament_games(round);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_channel ON chat_messages(channel_type, channel_id);
CREATE INDEX IF NOT EXISTS idx_rating_history_user_id ON rating_history(user_id);

-- Funciones para manejar fechas de actualización
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Disparadores para actualizar automáticamente las fechas de actualización
CREATE TRIGGER update_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at
BEFORE UPDATE ON profiles
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tournaments_updated_at
BEFORE UPDATE ON tournaments
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tournament_players_updated_at
BEFORE UPDATE ON tournament_players
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tournament_games_updated_at
BEFORE UPDATE ON tournament_games
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Función para actualizar estadísticas de usuario después de una partida
CREATE OR REPLACE FUNCTION update_user_stats()
RETURNS TRIGGER AS $$
BEGIN
  -- Actualizar estadísticas del jugador blanco
  IF NEW.white_player_id IS NOT NULL THEN
    UPDATE profiles
    SET 
      games_played = games_played + 1,
      games_won = games_won + CASE WHEN NEW.status = 'white_wins' THEN 1 ELSE 0 END,
      games_drawn = games_drawn + CASE WHEN NEW.status = 'draw' THEN 1 ELSE 0 END,
      games_lost = games_lost + CASE WHEN NEW.status = 'black_wins' THEN 1 ELSE 0 END,
      updated_at = NOW()
    WHERE user_id = NEW.white_player_id;
  END IF;

  -- Actualizar estadísticas del jugador negro
  IF NEW.black_player_id IS NOT NULL THEN
    UPDATE profiles
    SET 
      games_played = games_played + 1,
      games_won = games_won + CASE WHEN NEW.status = 'black_wins' THEN 1 ELSE 0 END,
      games_drawn = games_drawn + CASE WHEN NEW.status = 'draw' THEN 1 ELSE 0 END,
      games_lost = games_lost + CASE WHEN NEW.status = 'white_wins' THEN 1 ELSE 0 END,
      updated_at = NOW()
    WHERE user_id = NEW.black_player_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Disparador para actualizar estadísticas cuando termina una partida
CREATE TRIGGER update_stats_after_game
AFTER UPDATE OF status ON games
FOR EACH ROW
WHEN (NEW.status IN ('white_wins', 'black_wins', 'draw') AND OLD.status NOT IN ('white_wins', 'black_wins', 'draw'))
EXECUTE FUNCTION update_user_stats();

-- Crear un usuario administrador por defecto (cambiar la contraseña después)
-- La contraseña es 'admin123' (hasheada con bcrypt)
INSERT INTO users (id, email, username, password_hash, is_verified, is_active, role, created_at, updated_at)
VALUES (
  '00000000-0000-0000-0000-000000000000',
  'admin@ajedreztorns.com',
  'admin',
  '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
  TRUE,
  TRUE,
  'admin',
  NOW(),
  NOW()
)
ON CONFLICT (id) DO NOTHING;

-- Crear perfil para el administrador
INSERT INTO profiles (user_id, first_name, last_name, bio, created_at, updated_at)
VALUES (
  '00000000-0000-0000-0000-000000000000',
  'Administrador',
  'del Sistema',
  'Cuenta de administrador de AjedrezTorns',
  NOW(),
  NOW()
)
ON CONFLICT (user_id) DO NOTHING;
