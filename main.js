// ============================================================
// BUCLE PRINCIPAL
// ============================================================
var elZona = document.getElementById('zona');
var zonaActual = '';
function actualizarZona() {
  var m = Math.max(Math.abs(jugador.position.x), Math.abs(jugador.position.z));
  var z = m < 58 ? 'Centro' : (m < 92 ? 'Zona intermedia' : 'Periferia');
  if (z !== zonaActual) { zonaActual = z; elZona.textContent = 'Ciudad del Inicio · ' + z; }
}

var reloj = new THREE.Clock();

function bucle() {
  requestAnimationFrame(bucle);
  var dt = Math.min(reloj.getDelta(), 0.05);

  if (jugando) {
    tiempo += dt;
    moverJugador(dt);
    actualizarNPCs(dt);
    actualizarInteraccion();
    actualizarEstado(dt);
    actualizarZona();
  }

  // El sol acompaña al jugador para que las sombras se vean bien
  sol.position.set(jugador.position.x + 30, 50, jugador.position.z + 20);
  sol.target.position.copy(jugador.position);

  actualizarCamara(dt);
  renderer.render(escena, camara);
}

window.addEventListener('resize', function () {
  camara.aspect = window.innerWidth / window.innerHeight;
  camara.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

actualizarCamara(1);
bucle();
