// IA: Stocky - Motor clásico
module.exports = {
  name: 'Stocky',
  description: 'Motor de juego clásico: calcula la mejor jugada posible, estilo Stockfish.',
  getMove: async (fen, history) => {
    // Lógica de motor clásico (placeholder)
    return { move: 'c2c4', explanation: 'Jugada sólida para controlar el centro.' };
  }
};
