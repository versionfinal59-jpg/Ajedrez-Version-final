/**
 * IA: MatchMaker - Controla emparejamientos automáticos por ranking
 * Especialista en crear emparejamientos equilibrados y justos
 */
class MatchMaker {
  constructor() {
    this.name = 'MatchMaker';
    this.description = 'Controla emparejamientos automáticos por ranking. Crea partidas equilibradas basadas en el nivel de los jugadores.';
    this.style = 'matchmaking';
    
    // Configuraciones de emparejamiento
    this.matchingConfig = {
      maxRatingDifference: 200,
      preferredRatingDifference: 100,
      timeoutSeconds: 30,
      maxWaitTime: 300, // 5 minutos
      rankingWeights: {
        rating: 0.7,
        gameMode: 0.2,
        timeControl: 0.1
      }
    };
  }

  /**
   * Encuentra el mejor emparejamiento para un jugador
   * @param {Object} player - Jugador buscando partida
   * @param {Array} availablePlayers - Lista de jugadores disponibles
   * @param {Object} gameMode - Modo de juego solicitado
   * @returns {Object} Mejor emparejamiento encontrado
   */
  findBestMatch(player, availablePlayers, gameMode) {
    if (!availablePlayers || availablePlayers.length === 0) {
      return {
        match: null,
        reason: 'No hay jugadores disponibles',
        waitTime: 0
      };
    }

    const candidates = this.filterCandidates(player, availablePlayers, gameMode);
    if (candidates.length === 0) {
      return {
        match: null,
        reason: 'No se encontraron jugadores compatibles',
        waitTime: this.estimateWaitTime(player, gameMode),
        suggestions: this.getSuggestions(player, gameMode)
      };
    }

    const bestMatch = this.rankCandidates(player, candidates, gameMode)[0];
    
    return {
      match: bestMatch.player,
      compatibility: bestMatch.score,
      reason: this.getMatchReason(player, bestMatch.player, gameMode),
      estimatedGameDuration: this.estimateGameDuration(gameMode),
      fairnessIndex: this.calculateFairness(player, bestMatch.player)
    };
  }

  /**
   * Filtra candidatos válidos para emparejamiento
   * @param {Object} player - Jugador principal
   * @param {Array} availablePlayers - Jugadores disponibles
   * @param {Object} gameMode - Modo de juego
   * @returns {Array} Candidatos válidos
   */
  filterCandidates(player, availablePlayers, gameMode) {
    return availablePlayers.filter(candidate => {
      // No emparejarse consigo mismo
      if (candidate.id === player.id) return false;
      
      // Verificar diferencia de rating
      const ratingDiff = Math.abs(player.rating - candidate.rating);
      if (ratingDiff > this.matchingConfig.maxRatingDifference) return false;
      
      // Verificar compatibilidad de modo de juego
      if (!this.isGameModeCompatible(player, candidate, gameMode)) return false;
      
      // Verificar que no estén en lista negra mutua
      if (this.areBlocked(player, candidate)) return false;
      
      // Verificar disponibilidad
      if (candidate.status !== 'available') return false;
      
      return true;
    });
  }

  /**
   * Rankea candidatos por compatibilidad
   * @param {Object} player - Jugador principal
   * @param {Array} candidates - Candidatos válidos
   * @param {Object} gameMode - Modo de juego
   * @returns {Array} Candidatos rankeados por puntuación
   */
  rankCandidates(player, candidates, gameMode) {
    const scored = candidates.map(candidate => {
      const score = this.calculateCompatibilityScore(player, candidate, gameMode);
      return { player: candidate, score };
    });

    return scored.sort((a, b) => b.score - a.score);
  }

  /**
   * Calcula puntuación de compatibilidad entre jugadores
   * @param {Object} player1 - Primer jugador
   * @param {Object} player2 - Segundo jugador
   * @param {Object} gameMode - Modo de juego
   * @returns {number} Puntuación de compatibilidad (0-100)
   */
  calculateCompatibilityScore(player1, player2, gameMode) {
    let score = 0;
    const weights = this.matchingConfig.rankingWeights;

    // Puntuación por diferencia de rating (menor diferencia = mejor)
    const ratingDiff = Math.abs(player1.rating - player2.rating);
    const ratingScore = Math.max(0, 100 - (ratingDiff / 2));
    score += ratingScore * weights.rating;

    // Puntuación por experiencia en modo de juego
    const modeExperience1 = player1.gameModeStats?.[gameMode.id]?.gamesPlayed || 0;
    const modeExperience2 = player2.gameModeStats?.[gameMode.id]?.gamesPlayed || 0;
    const experienceDiff = Math.abs(modeExperience1 - modeExperience2);
    const experienceScore = Math.max(0, 100 - experienceDiff);
    score += experienceScore * weights.gameMode;

    // Puntuación por preferencia de control de tiempo
    const timeCompatibility = this.calculateTimeCompatibility(player1, player2, gameMode);
    score += timeCompatibility * weights.timeControl;

    // Bonus por factores adicionales
    score += this.calculateBonusFactors(player1, player2);

    return Math.min(100, Math.max(0, score));
  }

  /**
   * Calcula compatibilidad de control de tiempo
   * @param {Object} player1 - Primer jugador
   * @param {Object} player2 - Segundo jugador
   * @param {Object} gameMode - Modo de juego
   * @returns {number} Compatibilidad de tiempo (0-100)
   */
  calculateTimeCompatibility(player1, player2, gameMode) {
    const pref1 = player1.timeControlPreferences || {};
    const pref2 = player2.timeControlPreferences || {};
    
    const timeControl = gameMode.timeControl;
    const preferredTime1 = pref1[gameMode.category] || timeControl.initial;
    const preferredTime2 = pref2[gameMode.category] || timeControl.initial;
    
    const timeDiff = Math.abs(preferredTime1 - preferredTime2);
    return Math.max(0, 100 - (timeDiff / 10));
  }

  /**
   * Calcula factores bonus para compatibilidad
   * @param {Object} player1 - Primer jugador
   * @param {Object} player2 - Segundo jugador
   * @returns {number} Bonus adicional (0-20)
   */
  calculateBonusFactors(player1, player2) {
    let bonus = 0;

    // Bonus por misma región/zona horaria
    if (player1.region === player2.region) {
      bonus += 5;
    }

    // Bonus por idioma común
    if (player1.languages && player2.languages) {
      const commonLanguages = player1.languages.filter(lang => 
        player2.languages.includes(lang)
      );
      bonus += commonLanguages.length * 2;
    }

    // Bonus por nivel de actividad similar
    const activity1 = player1.recentActivity || 0;
    const activity2 = player2.recentActivity || 0;
    const activityDiff = Math.abs(activity1 - activity2);
    if (activityDiff < 10) bonus += 3;

    return Math.min(20, bonus);
  }

  /**
   * Verifica compatibilidad de modo de juego
   * @param {Object} player1 - Primer jugador
   * @param {Object} player2 - Segundo jugador
   * @param {Object} gameMode - Modo de juego
   * @returns {boolean} True si son compatibles
   */
  isGameModeCompatible(player1, player2, gameMode) {
    const prefs1 = player1.gameModePreferences || {};
    const prefs2 = player2.gameModePreferences || {};

    // Verificar si ambos aceptan el modo de juego
    if (prefs1.blacklist && prefs1.blacklist.includes(gameMode.id)) return false;
    if (prefs2.blacklist && prefs2.blacklist.includes(gameMode.id)) return false;

    return true;
  }

  /**
   * Verifica si dos jugadores están bloqueados mutuamente
   * @param {Object} player1 - Primer jugador
   * @param {Object} player2 - Segundo jugador
   * @returns {boolean} True si están bloqueados
   */
  areBlocked(player1, player2) {
    const blocked1 = player1.blockedUsers || [];
    const blocked2 = player2.blockedUsers || [];
    
    return blocked1.includes(player2.id) || blocked2.includes(player1.id);
  }

  /**
   * Estima tiempo de espera para encontrar partida
   * @param {Object} player - Jugador
   * @param {Object} gameMode - Modo de juego
   * @returns {number} Tiempo estimado en segundos
   */
  estimateWaitTime(player, gameMode) {
    // Factores que afectan el tiempo de espera
    const baseWaitTime = 30; // 30 segundos base
    
    let multiplier = 1;
    
    // Rating muy alto o muy bajo aumenta tiempo de espera
    if (player.rating > 2000 || player.rating < 800) {
      multiplier *= 1.5;
    }
    
    // Modos de juego menos populares
    const popularModes = ['blitz3_2', 'rapid10_5', 'bullet1_0'];
    if (!popularModes.includes(gameMode.id)) {
      multiplier *= 2;
    }
    
    // Hora del día (simulado)
    const hour = new Date().getHours();
    if (hour < 6 || hour > 23) {
      multiplier *= 1.3; // Menos jugadores durante la noche
    }
    
    return Math.min(this.matchingConfig.maxWaitTime, baseWaitTime * multiplier);
  }

  /**
   * Genera sugerencias para mejorar las posibilidades de emparejamiento
   * @param {Object} player - Jugador
   * @param {Object} gameMode - Modo de juego solicitado
   * @returns {Array} Lista de sugerencias
   */
  getSuggestions(player, gameMode) {
    const suggestions = [];

    if (player.rating > 1800) {
      suggestions.push({
        type: 'rating',
        message: 'Considera jugar contra oponentes con mayor diferencia de rating para encontrar partidas más rápido'
      });
    }

    const popularModes = ['blitz3_2', 'rapid10_5', 'bullet1_0'];
    if (!popularModes.includes(gameMode.id)) {
      suggestions.push({
        type: 'gamemode',
        message: 'Los modos Blitz y Rapid tienen más jugadores disponibles',
        alternatives: popularModes
      });
    }

    suggestions.push({
      type: 'time',
      message: 'Las horas pico (18:00-23:00) tienen más jugadores activos'
    });

    return suggestions;
  }

  /**
   * Calcula índice de equidad del emparejamiento
   * @param {Object} player1 - Primer jugador
   * @param {Object} player2 - Segundo jugador
   * @returns {number} Índice de equidad (0-100)
   */
  calculateFairness(player1, player2) {
    const ratingDiff = Math.abs(player1.rating - player2.rating);
    
    // Equidad perfecta = diferencia de 0 rating
    // Equidad aceptable = diferencia <= 100 rating
    // Equidad límite = diferencia <= 200 rating
    
    if (ratingDiff <= 50) return 100;
    if (ratingDiff <= 100) return 85;
    if (ratingDiff <= 150) return 70;
    if (ratingDiff <= 200) return 55;
    
    return Math.max(0, 55 - ((ratingDiff - 200) / 10));
  }

  /**
   * Genera razón del emparejamiento
   * @param {Object} player1 - Primer jugador
   * @param {Object} player2 - Segundo jugador
   * @param {Object} gameMode - Modo de juego
   * @returns {string} Razón del emparejamiento
   */
  getMatchReason(player1, player2, gameMode) {
    const ratingDiff = Math.abs(player1.rating - player2.rating);
    
    if (ratingDiff <= 50) {
      return 'Emparejamiento perfecto - ratings muy similares';
    } else if (ratingDiff <= 100) {
      return 'Buen emparejamiento - ratings compatibles';
    } else {
      return 'Emparejamiento aceptable - mejor oponente disponible';
    }
  }

  /**
   * Estima duración de la partida
   * @param {Object} gameMode - Modo de juego
   * @returns {number} Duración estimada en minutos
   */
  estimateGameDuration(gameMode) {
    const timeControl = gameMode.timeControl;
    const baseTime = timeControl.initial / 60; // Convertir a minutos
    const increment = timeControl.increment;
    
    // Estimación basada en movimientos promedio (40 movimientos por jugador)
    const estimatedMoves = 40;
    const incrementTotal = (increment * estimatedMoves) / 60;
    
    // Tiempo total estimado por jugador * 2
    return Math.round((baseTime + incrementTotal) * 2);
  }

  /**
   * Crea emparejamiento automático para torneo
   * @param {Array} players - Lista de jugadores
   * @param {String} tournamentType - Tipo de torneo
   * @returns {Array} Emparejamientos del torneo
   */
  createTournamentPairings(players, tournamentType = 'swiss') {
    switch (tournamentType) {
      case 'swiss':
        return this.createSwissPairings(players);
      case 'roundRobin':
        return this.createRoundRobinPairings(players);
      case 'elimination':
        return this.createEliminationPairings(players);
      default:
        return this.createSwissPairings(players);
    }
  }

  /**
   * Crea emparejamientos para sistema suizo
   * @param {Array} players - Lista de jugadores ordenados por puntuación
   * @returns {Array} Pares de jugadores
   */
  createSwissPairings(players) {
    const pairings = [];
    const playersLeft = [...players].sort((a, b) => b.tournamentScore - a.tournamentScore);
    
    while (playersLeft.length >= 2) {
      const player1 = playersLeft.shift();
      // Buscar el mejor oponente que no haya jugado contra player1
      let opponentIndex = -1;
      
      for (let i = 0; i < playersLeft.length; i++) {
        const player2 = playersLeft[i];
        if (!this.havePlayedBefore(player1, player2)) {
          opponentIndex = i;
          break;
        }
      }
      
      if (opponentIndex === -1 && playersLeft.length > 0) {
        // Si no encuentra oponente nuevo, tomar el más cercano en rating
        opponentIndex = 0;
      }
      
      if (opponentIndex >= 0) {
        const opponent = playersLeft.splice(opponentIndex, 1)[0];
        pairings.push({ white: player1, black: opponent });
      }
    }
    
    return pairings;
  }

  /**
   * Verifica si dos jugadores ya han jugado entre sí en el torneo
   * @param {Object} player1 - Primer jugador
   * @param {Object} player2 - Segundo jugador
   * @returns {boolean} True si ya jugaron
   */
  havePlayedBefore(player1, player2) {
    const opponents1 = player1.tournamentOpponents || [];
    return opponents1.includes(player2.id);
  }

  /**
   * Crea emparejamientos para torneo round robin
   * @param {Array} players - Lista de jugadores
   * @returns {Array} Todas las combinaciones posibles
   */
  createRoundRobinPairings(players) {
    const pairings = [];
    
    for (let i = 0; i < players.length; i++) {
      for (let j = i + 1; j < players.length; j++) {
        pairings.push({
          white: players[i],
          black: players[j]
        });
      }
    }
    
    return pairings;
  }

  /**
   * Crea emparejamientos para torneo de eliminación
   * @param {Array} players - Lista de jugadores
   * @returns {Array} Emparejamientos de primera ronda
   */
  createEliminationPairings(players) {
    const pairings = [];
    const shuffled = [...players].sort(() => Math.random() - 0.5);
    
    for (let i = 0; i < shuffled.length; i += 2) {
      if (i + 1 < shuffled.length) {
        pairings.push({
          white: shuffled[i],
          black: shuffled[i + 1]
        });
      }
    }
    
    return pairings;
  }
}

module.exports = MatchMaker;