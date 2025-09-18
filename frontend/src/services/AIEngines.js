// AIEngines.js - 20 motores de IA con estilos distintos
const AIEngines = {
  // Motores existentes (11)
  agresor: { name: "Agresor", description: "IA agresiva", difficulty: "intermedio", style: "agresivo" },
  aleatoria: { name: "Aleatoria", description: "IA aleatoria", difficulty: "principiante", style: "impredecible" },
  aperturus: { name: "Aperturus", description: "IA de aperturas", difficulty: "intermedio", style: "teórico" },
  creativo: { name: "Creativo", description: "IA creativa", difficulty: "avanzado", style: "creativo" },
  defensor: { name: "Defensor", description: "IA defensiva", difficulty: "intermedio", style: "defensivo" },
  humanoide: { name: "Humanoide", description: "IA humanoide", difficulty: "variable", style: "humano" },
  llm: { name: "LLM", description: "IA de lenguaje", difficulty: "avanzado", style: "analítico" },
  posicional: { name: "Posicional", description: "IA posicional", difficulty: "avanzado", style: "posicional" },
  stocky: { name: "Stocky", description: "IA tradicional", difficulty: "experto", style: "calculador" },
  stylo: { name: "Stylo", description: "IA adaptativa", difficulty: "avanzado", style: "adaptativo" },
  tactix: { name: "Tactix", description: "IA táctica", difficulty: "intermedio", style: "táctico" },
  
  // Nuevos motores (9)
  principiante: { name: "Principiante", description: "IA para novatos", difficulty: "principiante", style: "educativo" },
  maestro: { name: "Maestro", description: "IA de nivel maestro", difficulty: "experto", style: "maestro" },
  gambito: { name: "Gambito", description: "IA de sacrificios", difficulty: "intermedio", style: "sacrificio" },
  finales: { name: "Finales", description: "IA de finales", difficulty: "avanzado", style: "técnico" },
  blitz: { name: "Blitz", description: "IA rápida", difficulty: "intermedio", style: "rápido" },
  clasico: { name: "Clásico", description: "IA clásica", difficulty: "intermedio", style: "clásico" },
  romantico: { name: "Romántico", description: "IA romántica", difficulty: "intermedio", style: "romántico" },
  hipermoderno: { name: "Hipermoderno", description: "IA hipermoderna", difficulty: "avanzado", style: "hipermoderno" },
  sovietico: { name: "Soviético", description: "IA soviética", difficulty: "avanzado", style: "soviético" }
};

export default AIEngines;