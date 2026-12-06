// ============================================================
// ESTADO: hambre, dinero, comida y guardado
// ============================================================
var estado = { hambre: 100, dinero: CONFIG.dineroInicial };
var CLAVE_GUARDADO = 'mundoAbierto_partida_v1';
var menuAbierto = false, avisoHambre = false, tiempoGuardado = 0, temporizadorMensaje = null;

// Comida de la cafetería. Aquí se cambian los precios y cuánto recupera cada una.
var MENU = [
  { nombre: 'Galletita', tam: 'pequeña', precio: 3, hambre: 10 },
  { nombre: 'Sándwich', tam: 'normal', precio: 8, hambre: 30 },
  { nombre: 'Combo grande', tam: 'grande', precio: 15, hambre: 55 }
];

var nombreMenu = '';
var elHambre = document.getElementById('hambreBarra');
var elDinero = document.getElementById('dinero');
var elMensaje = document.getElementById('mensaje');
var elMenu = document.getElementById('menu');

function actualizarHUD() {
  elHambre.style.width = Math.round(estado.hambre) + '%';
  elHambre.style.background = estado.hambre < CONFIG.hambreBaja ? '#e05a4f' : (estado.hambre < 50 ? '#f0a03c' : '#6fcf6f');
  elDinero.textContent = '$' + estado.dinero;
}

function mostrarMensaje(texto) {
  elMensaje.textContent = texto;
  elMensaje.style.display = 'block';
  clearTimeout(temporizadorMensaje);
  temporizadorMensaje = setTimeout(function () { elMensaje.style.display = 'none'; }, 3000);
}

function guardar() {
  try {
    localStorage.setItem(CLAVE_GUARDADO, JSON.stringify({
      hambre: estado.hambre, dinero: estado.dinero, x: jugador.position.x, z: jugador.position.z
    }));
  } catch (err) { /* si el navegador no deja guardar, el juego sigue igual */ }
}

function cargar() {
  try {
    var s = JSON.parse(localStorage.getItem(CLAVE_GUARDADO));
    if (s && typeof s.hambre === 'number' && typeof s.dinero === 'number') {
      estado.hambre = Math.max(0, Math.min(100, s.hambre));
      estado.dinero = Math.max(0, s.dinero);
      if (typeof s.x === 'number' && typeof s.z === 'number') {
        jugador.position.set(s.x, 0, s.z);
        resolverColisiones(jugador.position);
      }
    }
  } catch (err) { /* no hay partida guardada */ }
}

function actualizarEstado(dt) {
  estado.hambre = Math.max(0, estado.hambre - CONFIG.hambrePorSegundo * dt);
  if (estado.hambre < CONFIG.hambreBaja && !avisoHambre) {
    avisoHambre = true;
    mostrarMensaje('Tienes hambre: te mueves más lento. Busca algo de comer.');
  }
  if (estado.hambre >= CONFIG.hambreBaja) avisoHambre = false;
  tiempoGuardado += dt;
  if (tiempoGuardado > 10) { tiempoGuardado = 0; guardar(); }
  actualizarHUD();
}

function dibujarMenu() {
  var h = '<b>' + nombreMenu + '</b><div class="saldo">Tienes $' + estado.dinero + '</div>';
  MENU.forEach(function (it, i) {
    h += '<div class="plato"><span>' + (i + 1) + ' · ' + it.nombre + ' (' + it.tam + ')</span><span>$' + it.precio + ' · +' + it.hambre + '</span></div>';
  });
  elMenu.innerHTML = h + '<small>Tecla del número: comprar · E: salir</small>';
}

function abrirMenu() {
  MENU = cercano.menu;
  nombreMenu = cercano.nombre;
  menuAbierto = true;
  elAviso.style.display = 'none';
  dibujarMenu();
  elMenu.style.display = 'block';
}

function cerrarMenu() {
  menuAbierto = false;
  elMenu.style.display = 'none';
}

function comprar(i) {
  var it = MENU[i];
  if (estado.hambre >= 98) { mostrarMensaje('Ya estás lleno.'); return; }
  if (estado.dinero < it.precio) { mostrarMensaje('No te alcanza el dinero.'); return; }
  estado.dinero -= it.precio;
  estado.hambre = Math.min(100, estado.hambre + it.hambre);
  mostrarMensaje('Comiste: ' + it.nombre + ' (+' + it.hambre + ' de hambre)');
  actualizarHUD();
  dibujarMenu();
  guardar();
}

// Botón de reiniciar (hay que tocarlo dos veces para no borrar por error)
var btnReiniciar = document.getElementById('reiniciar');
var seguro = false;
btnReiniciar.addEventListener('click', function (ev) {
  ev.stopPropagation();
  if (!seguro) {
    seguro = true;
    btnReiniciar.textContent = '¿Seguro? Toca otra vez';
    setTimeout(function () { seguro = false; btnReiniciar.textContent = 'Reiniciar partida'; }, 3000);
    return;
  }
  seguro = false;
  btnReiniciar.textContent = 'Reiniciar partida';
  estado.hambre = 100;
  estado.dinero = CONFIG.dineroInicial;
  jugador.position.set(0, 0, 9);
  actualizarHUD();
  guardar();
});

cargar();
actualizarHUD();
window.addEventListener('beforeunload', guardar);
