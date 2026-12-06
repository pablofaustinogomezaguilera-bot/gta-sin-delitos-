// ============================================================
// PERSONAJES (piezas Low Poly hechas con cajas)
// ============================================================
function pieza(w, h, d, color, x, y, z) {
  var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

// Una extremidad que gira desde arriba (hombro o cadera)
function extremidad(w, h, d, color, x, y, z) {
  var g = new THREE.Group();
  g.position.set(x, y, z);
  g.add(pieza(w, h, d, color, 0, -h / 2, 0));
  return g;
}

// Sirve para el jugador y para todos los NPC (solo cambian los colores)
function crearPersonaje(cChaqueta, cPantalon, cPelo, cPiel) {
  var grupo = new THREE.Group();
  var cuerpo = new THREE.Group();
  grupo.add(cuerpo);
  cuerpo.add(pieza(0.7, 0.85, 0.4, cChaqueta, 0, 1.25, 0));
  cuerpo.add(pieza(0.5, 0.5, 0.5, cPiel, 0, 1.95, 0));
  cuerpo.add(pieza(0.54, 0.2, 0.54, cPelo, 0, 2.2, 0));
  cuerpo.add(pieza(0.54, 0.45, 0.14, cPelo, 0, 1.98, -0.2));
  cuerpo.add(pieza(0.08, 0.08, 0.04, 0x222222, -0.12, 1.98, 0.26));
  cuerpo.add(pieza(0.08, 0.08, 0.04, 0x222222, 0.12, 1.98, 0.26));
  var brazoI = extremidad(0.22, 0.8, 0.25, cChaqueta, -0.5, 1.62, 0);
  var brazoD = extremidad(0.22, 0.8, 0.25, cChaqueta, 0.5, 1.62, 0);
  brazoI.add(pieza(0.2, 0.2, 0.22, cPiel, 0, -0.85, 0));
  brazoD.add(pieza(0.2, 0.2, 0.22, cPiel, 0, -0.85, 0));
  var piernaI = extremidad(0.3, 0.85, 0.3, cPantalon, -0.2, 0.85, 0);
  var piernaD = extremidad(0.3, 0.85, 0.3, cPantalon, 0.2, 0.85, 0);
  piernaI.add(pieza(0.32, 0.16, 0.44, 0xf2f2f2, 0, -0.78, 0.06));
  piernaD.add(pieza(0.32, 0.16, 0.44, 0xf2f2f2, 0, -0.78, 0.06));
  cuerpo.add(brazoI, brazoD, piernaI, piernaD);
  return { grupo: grupo, cuerpo: cuerpo, brazoI: brazoI, brazoD: brazoD, piernaI: piernaI, piernaD: piernaD };
}

var P = crearPersonaje(0x3b6ea5, 0x2b2f3a, 0x2a2018, 0xf1c7a0);
var jugador = P.grupo, cuerpo = P.cuerpo, brazoI = P.brazoI, brazoD = P.brazoD,
    piernaI = P.piernaI, piernaD = P.piernaD;
jugador.position.set(0, 0, 9);
escena.add(jugador);
