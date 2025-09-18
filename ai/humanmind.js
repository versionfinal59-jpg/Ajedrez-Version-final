const BaseAI = require('./BaseAI');

/**
 * IA: HumanMind - Analiza partidas como un jugador humano y sugiere jugadas
 * Especialista en comportamiento humano y patrones de pensamiento
 */
class HumanMind extends BaseAI {
  constructor(difficulty = 6) {
    super(difficulty);
    this.name = 'HumanMind';
    this.description = 'Analiza partidas como un jugador humano y sugiere jugadas. Emula patrones de pensamiento humano y comportamiento natural.';
    this.style = 'human-like';
    
    // Características de comportamiento humano
    this.humanTraits = {
      intuition: 0.7,           // Tendencia a jugadas intuitivas
      patternRecognition: 0.8,  // Reconocimiento de patrones
      emotionalBias: 0.3,       // Influencia emocional en decisiones
      timeManagement: 0.6,      // Gestión del tiempo
      experienceBias: 0.5,      // Sesgo hacia experiencias pasadas
      calculationDepth: 3,      // Profundidad típica de cálculo humano
      fatigueFactor: 0.0,       // Fatiga acumulada (0 = sin fatiga)
      confidenceLevel: 0.8      // Nivel de confianza general
    };
    
    // Patrones de error humano comunes
    this.errorPatterns = {
      miscalculation: 0.15,     // Errores de cálculo
      oversight: 0.12,          // No ver amenazas/oportunidades
      timePresure: 0.10,        // Errores por presión de tiempo
      overconfidence: 0.08,     // Exceso de confianza
      patternMismatch: 0.05,    // Aplicar mal un patrón conocido
      emotionalDecision: 0.07   // Decisiones emocionales
    };
    
    // Base de conocimiento de patrones típicos
    this.knownPatterns = [
      'fork', 'pin', 'skewer', 'discovery', 'deflection',
      'clearance', 'interference', 'zugzwang', 'stalemate',
      'backrank_mate', 'smothered_mate', 'queen_sac'
    ];
    
    // Memoria de partidas anteriores (simulada)
    this.gameMemory = [];
  }

  /**
   * Analiza una posición con mentalidad humana
   * @param {string} fen - Posición FEN
   * @param {Array} moveHistory - Historial de movimientos
   * @param {Object} gameContext - Contexto del juego
   * @returns {Object} Análisis humanizado
   */
  humanAnalysis(fen, moveHistory = [], gameContext = {}) {
    this.initialize(fen);
    
    const analysis = {
      position: fen,
      phase: this.determineGamePhase(),
      mood: this.assessPositionalMood(),
      threats: this.identifyHumanThreats(),
      opportunities: this.spotHumanOpportunities(),
      patterns: this.recognizePatterns(),
      candidateMoves: this.generateHumanCandidates(),
      thoughtProcess: this.simulateThoughtProcess(),
      confidence: this.calculateConfidence(),
      timeAllocation: this.suggestTimeUsage(gameContext.timeLeft),
      emotions: this.analyzeEmotionalState(moveHistory)
    };
    
    return analysis;
  }

  /**
   * Determina la fase del juego con criterio humano
   * @returns {string} Fase del juego
   */
  determineGamePhase() {
    const pieceCount = this.countPieces();
    const queensOnBoard = this.hasQueens();
    const developmentComplete = this.isDevelopmentComplete();
    
    if (pieceCount.total > 28 && !developmentComplete) {
      return 'opening';
    } else if (pieceCount.total > 12 && queensOnBoard) {
      return 'middlegame';
    } else {
      return 'endgame';
    }
  }

  /**
   * Evalúa el "estado de ánimo" posicional
   * @returns {Object} Evaluación emocional de la posición
   */
  assessPositionalMood() {
    let mood = {
      optimism: 0.5,      // Qué tan optimista debe sentirse
      aggression: 0.5,    // Qué tan agresivo ser
      defensiveness: 0.5, // Qué tan defensivo ser
      patience: 0.5       // Qué tan paciente ser
    };
    
    const evaluation = this.evaluate();
    const phase = this.determineGamePhase();
    
    // Ajustar optimismo basado en evaluación
    mood.optimism = Math.max(0, Math.min(1, 0.5 + evaluation / 200));
    
    // Ajustar agresión basada en fase y ventaja
    if (phase === 'middlegame' && evaluation > 50) {
      mood.aggression = 0.7;
    } else if (this.engine.inCheck()) {
      mood.defensiveness = 0.8;
      mood.aggression = 0.3;
    }
    
    // Paciencia en finales
    if (phase === 'endgame') {
      mood.patience = 0.8;
    }
    
    return mood;
  }

  /**
   * Identifica amenazas con perspectiva humana
   * @returns {Array} Lista de amenazas percibidas
   */
  identifyHumanThreats() {
    const threats = [];
    
    // Amenazas inmediatas (que un humano vería fácilmente)
    if (this.engine.inCheck()) {
      threats.push({
        type: 'check',
        severity: 'high',
        squares: this.getCheckingSquares(),
        urgency: 'immediate'
      });
    }
    
    // Amenazas tácticas básicas
    const tacticalThreats = this.findBasicTactics();
    threats.push(...tacticalThreats);
    
    // Amenazas posicionales (que un humano podría pasar por alto)
    const positionalThreats = this.findPositionalWeaknesses();
    threats.push(...positionalThreats);
    
    return threats.sort((a, b) => this.threatPriority(b) - this.threatPriority(a));
  }

  /**
   * Encuentra oportunidades con visión humana
   * @returns {Array} Lista de oportunidades
   */
  spotHumanOpportunities() {
    const opportunities = [];
    
    // Tácticas obvias (que un humano vería)
    const obviousTactics = this.findObviousTactics();
    opportunities.push(...obviousTactics);
    
    // Mejoras posicionales
    const positionalImprovements = this.findPositionalImprovements();
    opportunities.push(...positionalImprovements);
    
    // Oportunidades de simplificación (humanos tienden a simplificar)
    if (this.shouldSimplify()) {
      opportunities.push({
        type: 'simplification',
        benefit: 'reduce_complexity',
        moves: this.findSimplifyingMoves()
      });
    }
    
    return opportunities;
  }

  /**
   * Reconoce patrones familiares
   * @returns {Array} Patrones reconocidos
   */
  recognizePatterns() {
    const recognizedPatterns = [];
    
    // Buscar patrones conocidos en la posición
    for (const pattern of this.knownPatterns) {
      const recognition = this.checkPattern(pattern);
      if (recognition.confidence > 0.6) {
        recognizedPatterns.push({
          name: pattern,
          confidence: recognition.confidence,
          applicability: recognition.applicability,
          suggestedMoves: recognition.moves
        });
      }
    }
    
    // Patrones de partidas anteriores
    const memoryPatterns = this.checkMemoryPatterns();
    recognizedPatterns.push(...memoryPatterns);
    
    return recognizedPatterns;
  }

  /**
   * Genera movimientos candidatos con lógica humana
   * @returns {Array} Movimientos candidatos ordenados humanamente
   */
  generateHumanCandidates() {
    const allMoves = this.engine.moves({ verbose: true });
    const candidates = [];
    
    for (const move of allMoves) {
      // Evaluar cada movimiento con criterio humano
      const humanScore = this.evaluateHumanMove(move);
      
      candidates.push({
        move: move.san,
        from: move.from,
        to: move.to,
        piece: move.piece,
        captured: move.captured || null,
        humanScore: humanScore.total,
        reasoning: humanScore.reasoning,
        intuitionScore: humanScore.intuition,
        logicScore: humanScore.logic,
        riskLevel: humanScore.risk
      });
    }
    
    // Ordenar por puntuación humana (no necesariamente la mejor objetivamente)
    return candidates.sort((a, b) => b.humanScore - a.humanScore).slice(0, 5);
  }

  /**
   * Evalúa un movimiento con criterio humano
   * @param {Object} move - Movimiento a evaluar
   * @returns {Object} Evaluación humanizada
   */
  evaluateHumanMove(move) {
    const evaluation = {
      total: 0,
      logic: 0,
      intuition: 0,
      risk: 'medium',
      reasoning: []
    };
    
    // Hacer el movimiento temporalmente
    this.engine.move(move);
    const newPosition = this.evaluate();
    this.engine.undo();
    
    // Evaluación lógica básica
    evaluation.logic = newPosition;
    
    // Factores intuitivos humanos
    if (move.captured) {
      evaluation.intuition += 30; // Humanos prefieren capturas
      evaluation.reasoning.push('Captura material');
    }
    
    if (move.san.includes('+')) {
      evaluation.intuition += 20; // Los jaques son atractivos
      evaluation.reasoning.push('Da jaque');
    }
    
    // Movimientos hacia el centro son intuitivamente buenos
    const centerSquares = ['d4', 'd5', 'e4', 'e5'];
    if (centerSquares.includes(move.to)) {
      evaluation.intuition += 15;
      evaluation.reasoning.push('Controla el centro');
    }
    
    // Desarrollo de piezas
    if (this.isDevelopmentMove(move)) {
      evaluation.intuition += 10;
      evaluation.reasoning.push('Desarrolla pieza');
    }
    
    // Penalizar movimientos que parecen "raros"
    if (this.seemsUnnatural(move)) {
      evaluation.intuition -= 20;
      evaluation.reasoning.push('Movimiento poco natural');
    }
    
    // Calcular puntuación total con peso humano
    evaluation.total = 
      evaluation.logic * (1 - this.humanTraits.intuition) +
      evaluation.intuition * this.humanTraits.intuition;
    
    // Determinar nivel de riesgo
    if (move.san.includes('x') || move.to.match(/[1-2][8-7]/)) {
      evaluation.risk = move.captured ? 'low' : 'high';
    }
    
    return evaluation;
  }

  /**
   * Simula el proceso de pensamiento humano
   * @returns {Object} Proceso de pensamiento
   */
  simulateThoughtProcess() {
    const thoughts = {
      initialImpression: '',
      mainConcerns: [],
      calculations: [],
      finalDecision: '',
      confidence: 0,
      timeSpent: 0
    };
    
    // Impresión inicial (0-2 segundos)
    thoughts.initialImpression = this.getInitialImpression();
    
    // Preocupaciones principales (2-10 segundos)
    thoughts.mainConcerns = this.identifyMainConcerns();
    
    // Cálculos específicos (10-60 segundos)
    thoughts.calculations = this.performHumanCalculations();
    
    // Decisión final
    const candidates = this.generateHumanCandidates();
    if (candidates.length > 0) {
      thoughts.finalDecision = candidates[0].move;
      thoughts.confidence = candidates[0].humanScore / 100;
    }
    
    // Estimar tiempo gastado basado en complejidad
    thoughts.timeSpent = this.estimateThinkingTime();
    
    return thoughts;
  }

  /**
   * Obtiene la impresión inicial humana de la posición
   * @returns {string} Impresión inicial
   */
  getInitialImpression() {
    const evaluation = this.evaluate();
    const phase = this.determineGamePhase();
    
    if (this.engine.inCheck()) {
      return 'Estoy en jaque, necesito resolver esto inmediatamente';
    } else if (eval > 200) {
      return `Tengo clara ventaja en este ${phase}`;
    } else if (eval < -200) {
      return `Estoy en desventaja, necesito ser cuidadoso`;
    } else {
      return `Posición equilibrada, buscando mejoras gradual es`;
    }
  }

  /**
   * Identifica las principales preocupaciones
   * @returns {Array} Lista de preocupaciones
   */
  identifyMainConcerns() {
    const concerns = [];
    
    // Seguridad del rey
    if (!this.isKingSafe()) {
      concerns.push('Seguridad del rey comprometida');
    }
    
    // Piezas atacadas
    const attackedPieces = this.findAttackedPieces();
    if (attackedPieces.length > 0) {
      concerns.push(`${attackedPieces.length} pieza(s) bajo ataque`);
    }
    
    // Desarrollo pendiente
    if (!this.isDevelopmentComplete()) {
      concerns.push('Desarrollo incompleto');
    }
    
    // Debilidades posicionales
    const weaknesses = this.findPositionalWeaknesses();
    if (weaknesses.length > 0) {
      concerns.push('Debilidades posicionales detectadas');
    }
    
    return concerns;
  }

  /**
   * Realiza cálculos típicamente humanos
   * @returns {Array} Lista de cálculos realizados
   */
  performHumanCalculations() {
    const calculations = [];
    
    // Calcular variantes principales (limitado por capacidad humana)
    const mainLine = this.calculateMainLine(this.humanTraits.calculationDepth);
    if (mainLine.length > 0) {
      calculations.push({
        type: 'main_variation',
        moves: mainLine,
        evaluation: 'Variante principal calculada'
      });
    }
    
    // Verificar tácticas inmediatas
    const tactics = this.findImmediateTactics();
    if (tactics.length > 0) {
      calculations.push({
        type: 'tactical_check',
        result: tactics,
        evaluation: `${tactics.length} táctica(s) verificada(s)`
      });
    }
    
    // Evaluación intuitiva vs calculada
    const intuitive = this.getIntuitiveEvaluation();
    const calculated = this.evaluate();
    
    if (Math.abs(intuitive - calculated) > 50) {
      calculations.push({
        type: 'intuition_check',
        intuitive: intuitive,
        calculated: calculated,
        evaluation: 'Discrepancia entre intuición y cálculo'
      });
    }
    
    return calculations;
  }

  /**
   * Estima el tiempo que un humano gastaría pensando
   * @returns {number} Tiempo estimado en segundos
   */
  estimateThinkingTime() {
    let baseTime = 30; // 30 segundos base
    
    const complexity = this.assessPositionComplexity();
    const phase = this.determineGamePhase();
    
    // Ajustar por complejidad
    baseTime *= complexity;
    
    // Ajustar por fase del juego
    if (phase === 'endgame') {
      baseTime *= 1.5; // Los finales requieren más precisión
    } else if (phase === 'opening') {
      baseTime *= 0.5; // Aperturas suelen ser más automáticas
    }
    
    // Ajustar por presión de tiempo
    if (this.humanTraits.fatigueFactor > 0.5) {
      baseTime *= 0.7; // Fatiga reduce tiempo de cálculo
    }
    
    return Math.round(baseTime);
  }

  /**
   * Evalúa la complejidad de la posición
   * @returns {number} Factor de complejidad (0.5 - 2.0)
   */
  assessPositionComplexity() {
    let complexity = 1.0;
    
    const moveCount = this.engine.moves().length;
    const pieceCount = this.countPieces().total;
    
    // Más movimientos = más complejidad
    complexity += (moveCount - 20) / 40;
    
    // Más piezas = más complejidad
    complexity += (pieceCount - 20) / 20;
    
    // Posiciones tácticas son más complejas
    if (this.isTacticalPosition()) {
      complexity += 0.5;
    }
    
    return Math.max(0.5, Math.min(2.0, complexity));
  }

  /**
   * Sugiere jugadas con explicaciones humanas
   * @param {string} fen - Posición FEN
   * @param {Object} context - Contexto del juego
   * @returns {Object} Sugerencia humanizada
   */
  suggestMove(fen, context = {}) {
    const analysis = this.humanAnalysis(fen, context.moveHistory, context);
    const suggestion = {
      move: null,
      explanation: '',
      alternatives: [],
      confidence: 0,
      humanReasoning: '',
      warning: null
    };
    
    if (analysis.candidateMoves.length > 0) {
      const best = analysis.candidateMoves[0];
      
      suggestion.move = best.move;
      suggestion.confidence = best.humanScore / 100;
      suggestion.explanation = this.generateHumanExplanation(best, analysis);
      suggestion.alternatives = analysis.candidateMoves.slice(1, 3);
      
      // Advertencias humanas típicas
      if (best.riskLevel === 'high') {
        suggestion.warning = 'Este movimiento es arriesgado, considera alternativas';
      }
      
      if (analysis.emotions.pressure > 0.7) {
        suggestion.warning = 'Puede ser útil tomarse un momento extra para esta decisión';
      }
    }
    
    return suggestion;
  }

  /**
   * Genera explicación humanizada de un movimiento
   * @param {Object} move - Movimiento seleccionado
   * @param {Object} analysis - Análisis completo
   * @returns {string} Explicación humana
   */
  generateHumanExplanation(move, analysis) {
    let explanation = `${move.move}: `;
    
    // Razonamiento principal
    if (move.reasoning.length > 0) {
      explanation += move.reasoning.join(', ') + '. ';
    }
    
    // Contextualizar basado en la fase del juego
    switch (analysis.phase) {
      case 'opening':
        explanation += 'En la apertura, esto sigue principios sólidos de desarrollo.';
        break;
      case 'middlegame':
        explanation += 'En el medio juego, esto mejora la coordinación de las piezas.';
        break;
      case 'endgame':
        explanation += 'En el final, la precisión es clave y esto mantiene las mejores posibilidades.';
        break;
    }
    
    // Añadir consideraciones emocionales si son relevantes
    if (analysis.mood.aggression > 0.7) {
      explanation += ' Este movimiento mantiene la presión sobre el oponente.';
    } else if (analysis.mood.defensiveness > 0.7) {
      explanation += ' Este movimiento consolida la posición de manera segura.';
    }
    
    return explanation;
  }

  /**
   * Analiza el estado emocional basado en el historial
   * @param {Array} moveHistory - Historial de movimientos
   * @returns {Object} Estado emocional
   */
  analyzeEmotionalState(moveHistory) {
    return {
      pressure: 0.4,      // Nivel de presión sentida
      confidence: 0.7,    // Confianza en la posición
      frustration: 0.2,   // Nivel de frustración
      excitement: 0.5     // Nivel de excitación/interés
    };
  }

  // Métodos auxiliares
  countPieces() {
    const board = this.engine.board();
    let white = 0, black = 0;
    
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board[row][col];
        if (piece) {
          if (piece.color === 'w') white++;
          else black++;
        }
      }
    }
    
    return { white, black, total: white + black };
  }

  hasQueens() {
    return this.engine.board().flat().some(piece => piece && piece.type === 'q');
  }

  isDevelopmentComplete() {
    // Lógica simplificada para determinar si el desarrollo está completo
    const moveCount = this.engine.moveNumber();
    return moveCount > 10; // Aproximación
  }

  isDevelopmentMove(move) {
    const backRanks = ['1', '8'];
    return backRanks.includes(move.from[1]) && 
           (move.piece === 'n' || move.piece === 'b');
  }

  seemsUnnatural(move) {
    // Movimientos que parecen poco naturales para un humano
    return move.piece === 'k' && this.engine.moveNumber() < 10 && !move.flags.includes('c');
  }

  isKingSafe() {
    return !this.engine.inCheck() && !this.hasImmediateThreats();
  }

  hasImmediateThreats() {
    // Simplificado: verificar si hay amenazas inmediatas
    return false;
  }

  findAttackedPieces() {
    // Simplificado: encontrar piezas bajo ataque
    return [];
  }

  findPositionalWeaknesses() {
    // Simplificado: encontrar debilidades posicionales
    return [];
  }

  calculateMainLine(depth) {
    // Simplificado: calcular línea principal
    return [];
  }

  findImmediateTactics() {
    // Simplificado: encontrar tácticas inmediatas
    return [];
  }

  getIntuitiveEvaluation() {
    // Evaluación intuitiva basada en factores posicionales simples
    return this.evaluate() + (Math.random() - 0.5) * 100;
  }

  isTacticalPosition() {
    // Simplificado: determinar si la posición es táctica
    return this.engine.moves().some(move => move.san.includes('x'));
  }

  checkPattern(pattern) {
    // Simplificado: verificar si un patrón está presente
    return { confidence: Math.random(), applicability: 0.5, moves: [] };
  }

  checkMemoryPatterns() {
    // Simplificado: verificar patrones de memoria
    return [];
  }
}

module.exports = HumanMind;