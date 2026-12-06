// ============================================================
// CÁMARA EN TERCERA PERSONA
// ============================================================
var foco = new THREE.Vector3(0, 1.7, 10);
var distActual = CONFIG.distanciaCamara;
var rayo = new THREE.Raycaster();
var desplazamiento = new THREE.Vector3();
var deseada = new THREE.Vector3();

function actualizarCamara(dt) {
  // El punto que mira la cámara sigue al personaje con suavidad
  var objetivo = new THREE.Vector3(jugador.position.x, jugador.position.y + 1.7, jugador.position.z);
  foco.lerp(objetivo, 1 - Math.exp(-12 * dt));

  desplazamiento.set(
    Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    Math.cos(yaw) * Math.cos(pitch)
  ).normalize();

  // Si hay una pared entre el personaje y la cámara, acercarla
  var dist = CONFIG.distanciaCamara;
  rayo.set(objetivo, desplazamiento);
  rayo.far = dist + 0.3;
  var golpes = rayo.intersectObjects(mallas, false);
  if (golpes.length > 0) dist = Math.max(1.2, golpes[0].distance - 0.3);

  if (dist < distActual) distActual = dist;                         // se acerca de golpe
  else distActual += (dist - distActual) * Math.min(1, 5 * dt);     // se aleja despacio

  deseada.copy(foco).addScaledVector(desplazamiento, distActual);
  if (deseada.y < 0.4) deseada.y = 0.4;
  camara.position.copy(deseada);
  camara.lookAt(foco);
}
