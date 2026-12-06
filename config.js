// ============================================================
// CONFIGURACIÓN (aquí se cambian las velocidades y distancias)
// ============================================================
var CONFIG = {
  velCaminar: 4,        // metros por segundo
  velCorrer: 8,
  radioJugador: 0.45,   // qué tan "gordo" es para chocar con cosas
  distanciaCamara: 7,
  sensibilidad: 0.0025,
  limiteMapa: 112,      // el mapa va de -112 a 112
  maxNPC: 14,           // cuántos NPC se crean como máximo
  distanciaNPC: 60,     // más lejos que esto, el NPC no se calcula
  hambrePorSegundo: 0.4, // cuánto baja el hambre cada segundo (de 100 a 0)
  hambreBaja: 20,       // por debajo de esto el personaje se cansa
  dineroInicial: 100
};
