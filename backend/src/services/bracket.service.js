/**
 * Servicio para la generación y gestión de brackets de torneos
 * Soporta formatos ASCII, JSON y generación de imágenes
 */

import { v4 as uuidv4 } from 'uuid';

/**
 * Clase para generar y gestionar brackets de torneos
 */
class BracketService {
  /**
   * Genera un bracket de torneo en formato JSON
   * @param {Array} participants - Lista de participantes
   * @param {Object} options - Opciones de configuración
   * @returns {Object} - Bracket en formato JSON
   */
  generateJsonBracket(participants, options = {}) {
    const { tournamentType = 'single-elimination', seeding = 'random' } = options;
    
    // Asegurar que el número de participantes sea potencia de 2
    const participantCount = this._getNextPowerOfTwo(participants.length);
    let paddedParticipants = [...participants];
    
    // Rellenar con "bye" si es necesario
    while (paddedParticipants.length < participantCount) {
      paddedParticipants.push({ id: `bye-${paddedParticipants.length}`, name: 'BYE', isBye: true });
    }
    
    // Aplicar seeding
    if (seeding === 'random') {
      paddedParticipants = this._shuffleArray(paddedParticipants);
    }
    
    // Generar estructura de bracket
    const rounds = Math.log2(participantCount);
    const bracket = {
      id: uuidv4(),
      type: tournamentType,
      participants: paddedParticipants.length,
      rounds: [],
    };
    
    // Generar rondas
    for (let r = 0; r < rounds; r++) {
      const matchesInRound = Math.pow(2, rounds - r - 1);
      const round = {
        name: r === rounds - 1 ? 'Final' : r === rounds - 2 ? 'Semifinal' : `Ronda ${r + 1}`,
        matches: [],
      };
      
      // Generar partidas para la ronda
      for (let m = 0; m < matchesInRound; m++) {
        if (r === 0) {
          // Primera ronda - asignar participantes
          const match = {
            id: `${r}-${m}`,
            player1: paddedParticipants[m * 2],
            player2: paddedParticipants[m * 2 + 1],
            winner: null,
            score: { player1: 0, player2: 0 },
            status: 'pending',
          };
          
          // Manejar "byes" automáticamente
          if (match.player1.isBye) {
            match.winner = match.player2.id;
            match.status = 'completed';
          } else if (match.player2.isBye) {
            match.winner = match.player1.id;
            match.status = 'completed';
          }
          
          round.matches.push(match);
        } else {
          // Rondas posteriores - los ganadores se determinarán más tarde
          round.matches.push({
            id: `${r}-${m}`,
            player1: null,
            player2: null,
            winner: null,
            score: { player1: 0, player2: 0 },
            status: 'pending',
          });
        }
      }
      
      bracket.rounds.push(round);
    }
    
    return bracket;
  }
  
  /**
   * Genera un bracket de torneo en formato ASCII
   * @param {Object} bracket - Bracket en formato JSON
   * @returns {String} - Representación ASCII del bracket
   */
  generateAsciiBracket(bracket) {
    let asciiOutput = `=== TORNEO: ${bracket.id} (${bracket.participants} participantes) ===\n\n`;
    
    // Calcular el ancho máximo del nombre para alineación
    const maxNameLength = Math.max(
      ...bracket.rounds.flatMap(round => 
        round.matches.flatMap(match => [
          match.player1?.name?.length || 3, 
          match.player2?.name?.length || 3
        ])
      ),
      10
    );
    
    // Generar representación ASCII para cada ronda
    bracket.rounds.forEach((round, roundIndex) => {
      asciiOutput += `--- ${round.name} ---\n\n`;
      
      round.matches.forEach((match, matchIndex) => {
        const player1Name = match.player1?.name || '???';
        const player2Name = match.player2?.name || '???';
        const player1Score = match.score?.player1 || 0;
        const player2Score = match.score?.player2 || 0;
        const winnerMarker1 = match.winner === match.player1?.id ? ' ★' : '';
        const winnerMarker2 = match.winner === match.player2?.id ? ' ★' : '';
        
        asciiOutput += `Partida ${matchIndex + 1}:\n`;
        asciiOutput += `┌${'─'.repeat(maxNameLength + 10)}┐\n`;
        asciiOutput += `│ ${player1Name.padEnd(maxNameLength)} │ ${player1Score}${winnerMarker1} │\n`;
        asciiOutput += `├${'─'.repeat(maxNameLength + 10)}┤\n`;
        asciiOutput += `│ ${player2Name.padEnd(maxNameLength)} │ ${player2Score}${winnerMarker2} │\n`;
        asciiOutput += `└${'─'.repeat(maxNameLength + 10)}┘\n\n`;
      });
      
      asciiOutput += '\n';
    });
    
    return asciiOutput;
  }
  
  /**
   * Actualiza el resultado de una partida en el bracket
   * @param {Object} bracket - Bracket en formato JSON
   * @param {String} matchId - ID de la partida
   * @param {Object} result - Resultado de la partida
   * @returns {Object} - Bracket actualizado
   */
  updateMatchResult(bracket, matchId, result) {
    const [roundIndex, matchIndex] = matchId.split('-').map(Number);
    
    if (!bracket.rounds[roundIndex] || !bracket.rounds[roundIndex].matches[matchIndex]) {
      throw new Error(`Partida ${matchId} no encontrada`);
    }
    
    const match = bracket.rounds[roundIndex].matches[matchIndex];
    
    // Actualizar puntuación
    match.score = result.score;
    
    // Determinar ganador
    if (result.winnerId) {
      match.winner = result.winnerId;
      match.status = 'completed';
      
      // Propagar el ganador a la siguiente ronda si no es la final
      if (roundIndex < bracket.rounds.length - 1) {
        const nextRoundIndex = roundIndex + 1;
        const nextMatchIndex = Math.floor(matchIndex / 2);
        const nextMatch = bracket.rounds[nextRoundIndex].matches[nextMatchIndex];
        const isFirstMatch = matchIndex % 2 === 0;
        
        // Buscar el participante ganador
        const winner = match.player1?.id === result.winnerId ? match.player1 : match.player2;
        
        // Asignar al ganador a la siguiente ronda
        if (isFirstMatch) {
          nextMatch.player1 = winner;
        } else {
          nextMatch.player2 = winner;
        }
      }
    }
    
    return bracket;
  }
  
  /**
   * Obtiene la siguiente potencia de 2 mayor o igual al número dado
   * @param {Number} n - Número
   * @returns {Number} - Siguiente potencia de 2
   * @private
   */
  _getNextPowerOfTwo(n) {
    if (n <= 0) return 1;
    n--;
    n |= n >> 1;
    n |= n >> 2;
    n |= n >> 4;
    n |= n >> 8;
    n |= n >> 16;
    return n + 1;
  }
  
  /**
   * Mezcla aleatoriamente un array
   * @param {Array} array - Array a mezclar
   * @returns {Array} - Array mezclado
   * @private
   */
  _shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }
}

export default new BracketService();