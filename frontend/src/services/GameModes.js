// Definición de todos los modos de juego disponibles en la plataforma

// Modos Clásicos
const ClassicModes = {
  blitz3_2: {
    id: 'blitz3_2',
    name: 'Blitz 3+2',
    category: 'classic',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 180, increment: 2 },
    description: 'Tiempo rápido, partidas intensas',
    rules: 'standard'
  },
  blitz5_0: {
    id: 'blitz5_0',
    name: 'Blitz 5+0',
    category: 'classic',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 300, increment: 0 },
    description: 'Sin incremento',
    rules: 'standard'
  },
  rapid10_5: {
    id: 'rapid10_5',
    name: 'Rapid 10+5',
    category: 'classic',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 5 },
    description: 'Incremento 5s por jugada',
    rules: 'standard'
  },
  rapid15_0: {
    id: 'rapid15_0',
    name: 'Rapid 15+0',
    category: 'classic',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 900, increment: 0 },
    description: 'Partidas más largas',
    rules: 'standard'
  },
  bullet1_0: {
    id: 'bullet1_0',
    name: 'Bullet 1+0',
    category: 'classic',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 60, increment: 0 },
    description: '1 minuto sin incremento',
    rules: 'standard'
  },
  bullet2_1: {
    id: 'bullet2_1',
    name: 'Bullet 2+1',
    category: 'classic',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 120, increment: 1 },
    description: '2 minutos con incremento 1s',
    rules: 'standard'
  },
  classic30_0: {
    id: 'classic30_0',
    name: 'Clásico 30+0',
    category: 'classic',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 1800, increment: 0 },
    description: 'Control de tiempo largo',
    rules: 'standard'
  },
  classic45_15: {
    id: 'classic45_15',
    name: 'Clásico 45+15',
    category: 'classic',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 2700, increment: 15 },
    description: 'Incremento de 15s',
    rules: 'standard'
  },
  dailyTurns: {
    id: 'dailyTurns',
    name: 'Partida por turnos diarios',
    category: 'classic',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 86400, increment: 0 }, // 24 horas en segundos
    description: '1 jugada cada 24h',
    rules: 'standard'
  },
  arena: {
    id: 'arena',
    name: 'Arena',
    category: 'classic',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 180, increment: 0 }, // Configurable
    description: 'Múltiples partidas seguidas',
    rules: 'standard'
  }
};

// Modos Especiales
const SpecialModes = {
  kingOfTheHill: {
    id: 'kingOfTheHill',
    name: 'King of the Hill',
    category: 'special',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Gana quien lleve el rey al centro',
    rules: 'kingOfTheHill',
    specialElements: {
      centerHighlight: true
    }
  },
  threeCheck: {
    id: 'threeCheck',
    name: 'Three Check',
    category: 'special',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Contador de jaques visible',
    rules: 'threeCheck',
    specialElements: {
      checkCounter: true
    }
  },
  atomic: {
    id: 'atomic',
    name: 'Atomic',
    category: 'special',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Capturas eliminan piezas adyacentes',
    rules: 'atomic',
    specialElements: {
      explosionEffect: true
    }
  },
  horde: {
    id: 'horde',
    name: 'Horde',
    category: 'special',
    boardType: 'extended',
    boardSize: '8x16',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Jugador con horda de peones',
    rules: 'horde',
    specialElements: {
      extraPawns: true
    }
  },
  racingKings: {
    id: 'racingKings',
    name: 'Racing Kings',
    category: 'special',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Gana quien lleva el rey a última fila',
    rules: 'racingKings',
    specialElements: {
      finishLine: true
    }
  },
  bughouse: {
    id: 'bughouse',
    name: 'Bughouse',
    category: 'special',
    boardType: 'double',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Capturas pasan al compañero',
    rules: 'bughouse',
    specialElements: {
      capturedPieceTransfer: true
    }
  },
  chess960: {
    id: 'chess960',
    name: 'Chess960',
    category: 'special',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Posición inicial aleatoria',
    rules: 'chess960',
    specialElements: {
      randomInitialPosition: true
    }
  },
  kingRandom: {
    id: 'kingRandom',
    name: 'King Random',
    category: 'special',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Solo rey en posición aleatoria',
    rules: 'kingRandom',
    specialElements: {
      onlyKing: true
    }
  },
  pawnBattle: {
    id: 'pawnBattle',
    name: 'Pawn Battle',
    category: 'special',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Solo peones y reyes',
    rules: 'pawnBattle',
    specialElements: {
      onlyPawnsAndKings: true
    }
  },
  nightmare: {
    id: 'nightmare',
    name: 'Nightmare',
    category: 'special',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Movimientos limitados aleatorios',
    rules: 'nightmare',
    specialElements: {
      randomLimitedMoves: true
    }
  },
  mirrorChess: {
    id: 'mirrorChess',
    name: 'Mirror Chess',
    category: 'special',
    boardType: 'double',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Movimientos se reflejan',
    rules: 'mirrorChess',
    specialElements: {
      mirrorEffect: true
    }
  },
  fogOfWar: {
    id: 'fogOfWar',
    name: 'Fog of War',
    category: 'special',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Solo se ve lo que tus piezas pueden atacar',
    rules: 'fogOfWar',
    specialElements: {
      limitedVisibility: true
    }
  },
  swapChess: {
    id: 'swapChess',
    name: 'Swap Chess',
    category: 'special',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Intercambio de tableros cada 5 jugadas',
    rules: 'swapChess',
    specialElements: {
      boardSwap: true
    }
  },
  timeBomb: {
    id: 'timeBomb',
    name: 'Time Bomb',
    category: 'special',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Cada 10 jugadas se pierden piezas aleatorias',
    rules: 'timeBomb',
    specialElements: {
      randomPieceLoss: true
    }
  },
  invisibleChess: {
    id: 'invisibleChess',
    name: 'Invisible Chess',
    category: 'special',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Piezas ocultas visualmente',
    rules: 'invisibleChess',
    specialElements: {
      invisiblePieces: true
    }
  }
};

// Modos de Torneo
const TournamentModes = {
  roundRobin: {
    id: 'roundRobin',
    name: 'Round Robin',
    category: 'tournament',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Todos contra todos',
    rules: 'standard',
    tournamentType: 'roundRobin'
  },
  elimination: {
    id: 'elimination',
    name: 'Eliminación Directa',
    category: 'tournament',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Pierde y queda fuera',
    rules: 'standard',
    tournamentType: 'elimination'
  },
  swiss: {
    id: 'swiss',
    name: 'Swiss System',
    category: 'tournament',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Emparejamientos por resultados previos',
    rules: 'standard',
    tournamentType: 'swiss'
  },
  teamBattle: {
    id: 'teamBattle',
    name: 'Team Battle',
    category: 'tournament',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Equipo de 2-5 jugadores',
    rules: 'standard',
    tournamentType: 'team'
  },
  arenaMultiplayer: {
    id: 'arenaMultiplayer',
    name: 'Arena Multijugador',
    category: 'tournament',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 180, increment: 0 }, // Configurable
    description: 'Jugadas rápidas consecutivas',
    rules: 'standard',
    tournamentType: 'arena'
  },
  kingOfTheHillTournament: {
    id: 'kingOfTheHillTournament',
    name: 'King of the Hill Tournament',
    category: 'tournament',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Torneo de King of the Hill',
    rules: 'kingOfTheHill',
    tournamentType: 'swiss',
    specialElements: {
      centerHighlight: true
    }
  },
  atomicTournament: {
    id: 'atomicTournament',
    name: 'Atomic Tournament',
    category: 'tournament',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Torneo de Atomic',
    rules: 'atomic',
    tournamentType: 'swiss',
    specialElements: {
      explosionEffect: true
    }
  },
  chess960Tournament: {
    id: 'chess960Tournament',
    name: 'Chess960 Tournament',
    category: 'tournament',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Torneo de Chess960',
    rules: 'chess960',
    tournamentType: 'swiss',
    specialElements: {
      randomInitialPosition: true
    }
  },
  fogOfWarTournament: {
    id: 'fogOfWarTournament',
    name: 'Fog of War Tournament',
    category: 'tournament',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 }, // Configurable
    description: 'Torneo con visibilidad limitada',
    rules: 'fogOfWar',
    tournamentType: 'swiss',
    specialElements: {
      limitedVisibility: true
    }
  },
  bulletTournament: {
    id: 'bulletTournament',
    name: 'Bullet Tournament',
    category: 'tournament',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 60, increment: 0 }, // Configurable
    description: 'Rápidas partidas 1+0 o 2+1',
    rules: 'standard',
    tournamentType: 'arena'
  }
};

// Modos Únicos de la plataforma
const UniqueModes = {
  speedChessRandom: {
    id: 'speedChessRandom',
    name: 'Speed Chess Random',
    category: 'unique',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 180, increment: 0 }, // Aleatorio entre 60-180 segundos
    description: 'Partidas de 1-3 minutos aleatorias',
    rules: 'standard',
    specialElements: {
      randomTimeControl: true
    }
  },
  chessPuzzleBattle: {
    id: 'chessPuzzleBattle',
    name: 'Chess Puzzle Battle',
    category: 'unique',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 300, increment: 0 },
    description: 'Competición de resolución de puzzles',
    rules: 'puzzle',
    specialElements: {
      puzzleMode: true
    }
  },
  trainingMode: {
    id: 'trainingMode',
    name: 'Training Mode',
    category: 'unique',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 0, increment: 0 }, // Sin límite de tiempo
    description: 'IA guía movimientos',
    rules: 'training',
    specialElements: {
      aiGuidance: true
    }
  },
  historicalGames: {
    id: 'historicalGames',
    name: 'Historical Games',
    category: 'unique',
    boardType: 'historical',
    boardSize: '8x8',
    pieceColors: { white: '#D4AF37', black: '#4B3621' }, // Dorado y marrón oscuro
    timeControl: { initial: 0, increment: 0 }, // Sin límite de tiempo
    description: 'Partidas históricas famosas',
    rules: 'historical',
    specialElements: {
      historicalPieces: true
    }
  },
  challengeMode: {
    id: 'challengeMode',
    name: 'Challenge Mode',
    category: 'unique',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 },
    description: 'Objetivos especiales por partida',
    rules: 'challenge',
    specialElements: {
      objectives: true
    }
  },
  tacticalArena: {
    id: 'tacticalArena',
    name: 'Tactical Arena',
    category: 'unique',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 300, increment: 0 },
    description: 'Retos de tácticas rápidas',
    rules: 'tactical',
    specialElements: {
      tacticalChallenges: true
    }
  },
  endgameSimulator: {
    id: 'endgameSimulator',
    name: 'Endgame Simulator',
    category: 'unique',
    boardType: 'reduced',
    boardSize: '6x6',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 300, increment: 0 },
    description: 'Práctica de finales',
    rules: 'endgame',
    specialElements: {
      reducedBoard: true
    }
  },
  crazyPieces: {
    id: 'crazyPieces',
    name: 'Crazy Pieces',
    category: 'unique',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 },
    description: 'Piezas con movimientos alternativos',
    rules: 'crazyPieces',
    specialElements: {
      alternativeMovements: true
    }
  },
  puzzleRace: {
    id: 'puzzleRace',
    name: 'Puzzle Race',
    category: 'unique',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 300, increment: 0 },
    description: 'Resolver puzzles antes que IA rival',
    rules: 'puzzleRace',
    specialElements: {
      raceMode: true
    }
  },
  aiChallenge: {
    id: 'aiChallenge',
    name: 'AI Challenge',
    category: 'unique',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 },
    description: 'Jugador vs IA',
    rules: 'standard',
    specialElements: {
      aiOpponent: true
    }
  },
  teamAiBattle: {
    id: 'teamAiBattle',
    name: 'Team AI Battle',
    category: 'unique',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 },
    description: 'Equipo de jugadores vs equipo de IAs',
    rules: 'teamBattle',
    specialElements: {
      teamPlay: true
    }
  },
  mirrorArena: {
    id: 'mirrorArena',
    name: 'Mirror Arena',
    category: 'unique',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 },
    description: 'Movimientos espejo',
    rules: 'mirror',
    specialElements: {
      mirrorMovements: true
    }
  },
  fogOfWarExtreme: {
    id: 'fogOfWarExtreme',
    name: 'Fog of War Extreme',
    category: 'unique',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 },
    description: 'Piezas invisibles hasta atacar',
    rules: 'fogOfWarExtreme',
    specialElements: {
      extremeFog: true
    }
  },
  timePressureDuel: {
    id: 'timePressureDuel',
    name: 'Time Pressure Duel',
    category: 'unique',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 30, increment: 0 },
    description: 'Reloj muy rápido (30s por jugador)',
    rules: 'standard',
    specialElements: {
      extremeTimeControl: true
    }
  },
  atomicChaos: {
    id: 'atomicChaos',
    name: 'Atomic Chaos',
    category: 'unique',
    boardType: 'standard',
    boardSize: '8x8',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 },
    description: 'Efectos de explosión',
    rules: 'atomicChaos',
    specialElements: {
      chaosExplosions: true
    }
  },
  hordeChallenge: {
    id: 'hordeChallenge',
    name: 'Horde Challenge',
    category: 'unique',
    boardType: 'extended',
    boardSize: '8x16',
    pieceColors: { white: '#FFFFFF', black: '#000000' },
    timeControl: { initial: 600, increment: 0 },
    description: 'Desafío contra horda de peones',
    rules: 'hordeChallenge',
    specialElements: {
      hordeMode: true
    }
  }
};

// Exportar todos los modos
export const AllGameModes = {
  ...ClassicModes,
  ...SpecialModes,
  ...TournamentModes,
  ...UniqueModes
};

// Exportar por categorías
export const GameModeCategories = {
  classic: Object.values(ClassicModes),
  special: Object.values(SpecialModes),
  tournament: Object.values(TournamentModes),
  unique: Object.values(UniqueModes)
};

export default {
  ClassicModes,
  SpecialModes,
  TournamentModes,
  UniqueModes,
  AllGameModes,
  GameModeCategories
};