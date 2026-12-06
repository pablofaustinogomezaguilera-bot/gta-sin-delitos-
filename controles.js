// ============================================================
// CONTROLES
// ============================================================
var teclas = {};
var jugando = false;
var yaw = 0;       // giro horizontal de la cámara
var pitch = 0.3;   // inclinación vertical de la cámara
var raton = false; // botón del ratón apretado (por si no hay bloqueo)

window.addEventListener('keydown', function (e) {
  teclas[e.code] = true;
  if (e.code === 'KeyE' && !e.repeat) interactuar();
  if (menuAbierto && !e.repeat) {
    var num = parseInt(e.key, 10);
    if (num >= 1 && num <= MENU.length) comprar(num - 1);
  }
});
window.addEventListener('keyup', function (e) { teclas[e.code] = false; });
window.addEventListener('mousedown', function () { raton = true; });
window.addEventListener('mouseup', function () { raton = false; });

window.addEventListener('mousemove', function (e) {
  if (!jugando) return;
  var bloqueado = document.pointerLockElement === renderer.domElement;
  if (bloqueado || raton) {
    yaw -= e.movementX * CONFIG.sensibilidad;
    pitch += e.movementY * CONFIG.sensibilidad;
    pitch = Math.max(-0.15, Math.min(1.2, pitch));
  }
});

var pantallaPausa = document.getElementById('pausa');

pantallaPausa.addEventListener('click', function () {
  jugando = true;
  pantallaPausa.style.display = 'none';
  try { renderer.domElement.requestPointerLock(); } catch (err) { /* sin bloqueo, se usa arrastrar */ }
});

// Al apretar Esc el navegador suelta el ratón: eso es la pausa
document.addEventListener('pointerlockchange', function () {
  if (document.pointerLockElement !== renderer.domElement && jugando) {
    jugando = false;
    guardar();
    pantallaPausa.style.display = 'flex';
  }
});

// ============================================================
// MOVIMIENTO Y COLISIONES
// ============================================================
var anguloMirada = 0;   // hacia dónde mira el personaje
var fase = 0;           // avance del ciclo de caminata
var amplitud = 0;       // cuánto se mueven brazos y piernas
var inclinacion = 0;
var tiempo = 0;

function difAngulo(a, b) {
  var d = (b - a + Math.PI) % (Math.PI * 2);
  if (d < 0) d += Math.PI * 2;
  return d - Math.PI;
}

// Si el jugador queda dentro de algo, lo saca por el lado más cercano
function resolverColisiones(pos) {
  var R = CONFIG.radioJugador;
  for (var pasada = 0; pasada < 2; pasada++) {
    for (var i = 0; i < colisionadores.length; i++) {
      var c = colisionadores[i];
      var cx = Math.max(c.minX, Math.min(pos.x, c.maxX));
      var cz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      var dx = pos.x - cx;
      var dz = pos.z - cz;
      var d2 = dx * dx + dz * dz;
      if (d2 < R * R) {
        if (d2 > 1e-8) {
          var d = Math.sqrt(d2);
          pos.x = cx + (dx / d) * R;
          pos.z = cz + (dz / d) * R;
        } else {
          var izq = pos.x - c.minX, der = c.maxX - pos.x;
          var arr = pos.z - c.minZ, aba = c.maxZ - pos.z;
          var m = Math.min(izq, der, arr, aba);
          if (m === izq) pos.x = c.minX - R;
          else if (m === der) pos.x = c.maxX + R;
          else if (m === arr) pos.z = c.minZ - R;
          else pos.z = c.maxZ + R;
        }
      }
    }
  }
}

function moverJugador(dt) {
  var libre = (dialogoAbierto || menuAbierto) ? 0 : 1; // sin moverse mientras se habla
  var avance = libre * ((teclas['KeyW'] ? 1 : 0) - (teclas['KeyS'] ? 1 : 0));
  var lado = libre * ((teclas['KeyD'] ? 1 : 0) - (teclas['KeyA'] ? 1 : 0));
  var corriendo = !!(teclas['ShiftLeft'] || teclas['ShiftRight']);

  // Adelante y derecha según hacia dónde mira la cámara
  var dx = -Math.sin(yaw) * avance + Math.cos(yaw) * lado;
  var dz = -Math.cos(yaw) * avance - Math.sin(yaw) * lado;
  var largo = Math.sqrt(dx * dx + dz * dz);
  var seMueve = largo > 0.001;

  if (seMueve) {
    dx /= largo;
    dz /= largo;
    var cansado = estado.hambre < CONFIG.hambreBaja; // con mucha hambre no se puede correr
    if (cansado) corriendo = false;
    var vel = (corriendo ? CONFIG.velCorrer : CONFIG.velCaminar) * (cansado ? 0.75 : 1);
    jugador.position.x += dx * vel * dt;
    jugador.position.z += dz * vel * dt;

    // Girar suavemente hacia donde camina
    var objetivo = Math.atan2(dx, dz);
    anguloMirada += difAngulo(anguloMirada, objetivo) * Math.min(1, 12 * dt);
  }

  resolverColisiones(jugador.position);
  empujarNPCs(jugador.position);

  var L = CONFIG.limiteMapa - 1;
  jugador.position.x = Math.max(-L, Math.min(L, jugador.position.x));
  jugador.position.z = Math.max(-L, Math.min(L, jugador.position.z));
  jugador.rotation.y = anguloMirada;

  // Animación: espera, caminar y correr
  var ampObjetivo = seMueve ? (corriendo ? 1.2 : 0.75) : 0;
  var velAnim = corriendo ? 13 : 8;
  amplitud += (ampObjetivo - amplitud) * Math.min(1, 10 * dt);
  if (seMueve) fase += dt * velAnim;

  var balanceo = Math.sin(fase) * amplitud;
  brazoI.rotation.x = balanceo;
  brazoD.rotation.x = -balanceo;
  piernaI.rotation.x = -balanceo;
  piernaD.rotation.x = balanceo;

  var inclObjetivo = seMueve && corriendo ? 0.18 : 0;
  inclinacion += (inclObjetivo - inclinacion) * Math.min(1, 8 * dt);
  cuerpo.rotation.x = inclinacion;

  // En espera: respira un poquito
  var respiro = Math.sin(tiempo * 2) * 0.02 * (1 - Math.min(1, amplitud * 2));
  brazoI.rotation.z = 0.05 + respiro;
  brazoD.rotation.z = -0.05 - respiro;
  cuerpo.position.y = Math.abs(Math.sin(fase)) * 0.06 * amplitud;
}
