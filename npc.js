// ============================================================
// NPC E INTERACCIONES
// ============================================================
var npcs = [];
var cercano = null, dialogoActual = null, indiceFrase = 0, dialogoAbierto = false;
var elAviso = document.getElementById('aviso');
var elDialogo = document.getElementById('dialogo');
var elNombre = document.getElementById('dNombre');
var elTexto = document.getElementById('dTexto');
var elHint = document.getElementById('dHint');

// Datos de los NPC. Para agregar uno nuevo, copia una línea y cambia los valores.
var datosNPC = [
  { nombre: 'Empleado de la cafetería', tipo: 'quieto', x: 16.5, z: -7, ang: 0, chaqueta: 0xc0392b, pantalon: 0x333a46, pelo: 0x4a2f1b,
    frases: ['¡Buenas! Pasa y pide lo que quieras.', 'Estamos buscando gente para trabajar. Hay varios puestos disponibles por la zona.'] },
  { nombre: 'Empleado del supermercado', tipo: 'quieto', x: 32.5, z: -7, ang: 0, chaqueta: 0x2e8b57, pantalon: 0x333a46, pelo: 0x1d1d1d,
    frases: ['Bienvenido. Hoy hay buenas ofertas en comida preparada.'] },
  { nombre: 'Empleado de la oficina de empleos', tipo: 'quieto', x: 48.5, z: -7, ang: 0, chaqueta: 0x555555, pantalon: 0x2b2f3a, pelo: 0x6b3a1e,
    frases: ['Aquí se reparten los trabajos de la ciudad.', 'Todavía estamos armando los puestos. Vuelve pronto.'] },
  { nombre: 'Vecino', tipo: 'caminar', x: -30, z: -5, ruta: [[38, -5], [-38, -5]], chaqueta: 0x5b8a3c, pantalon: 0x3a3a4a, pelo: 0x1d1d1d,
    frases: ['¡Buen día! Qué lindo está el barrio hoy.', 'Dicen que pronto van a abrir más locales por la zona.'] },
  { nombre: 'Vecina', tipo: 'caminar', x: 30, z: 5, ruta: [[-38, 5], [38, 5]], chaqueta: 0xd96a8a, pantalon: 0x4a4a68, pelo: 0x6b3a1e,
    frases: ['Camino un rato todas las mañanas.', 'El parque queda al suroeste, junto a la avenida. Vale la pena pasar.'] },
  { nombre: 'Joven del banco', tipo: 'sentado', x: PX + 5, z: PZ + 3.5, ang: Math.PI, chaqueta: 0x7a4fb0, pantalon: 0x2b2f3a, pelo: 0xe0b040,
    frases: ['Vengo a este banco a descansar un rato.', 'Desde acá se ve toda la fuente. Es muy tranquilo.'] },
  { nombre: 'Corredora del parque', tipo: 'caminar', x: PX + 8, z: PZ + 8, ruta: [[PX + 8, PZ - 8], [PX - 8, PZ - 8], [PX - 8, PZ + 8], [PX + 8, PZ + 8]],
    vel: 2.2, chaqueta: 0xf08a24, pantalon: 0x222222, pelo: 0x2a2018,
    frases: ['Doy unas vueltas al parque para despejarme.'] },
  { nombre: 'Paseador', tipo: 'quieto', x: PX + 3.5, z: PZ + 3.5, ang: -2.36, chaqueta: 0x3c9ba8, pantalon: 0x6b6b6b, pelo: 0x3a2a1a,
    frases: ['Me gusta mirar la fuente. Siempre está en calma.'] },
  { nombre: 'Paseante del anillo', tipo: 'caminar', x: -56, z: -40, ruta: [[-56, 50], [-56, -50]], chaqueta: 0x8a6bbf, pantalon: 0x3a3a4a, pelo: 0x2a2018,
    frases: ['Doy la vuelta por el anillo de la ciudad para hacer ejercicio.', 'Más allá del anillo hay talleres, una gasolinera y el centro comunitario.'] },
  { nombre: 'Mecánico', tipo: 'quieto', x: 65, z: -31, ang: -Math.PI / 2, chaqueta: 0x3a4a8a, pantalon: 0x2b2f3a, pelo: 0x1d1d1d,
    frases: ['Aquí hacemos reparaciones y mejoras.', 'Cuando tengas un vehículo, pasa a verme.'] },
  { nombre: 'Vendedor de AutoPlaza', tipo: 'quieto', x: 65, z: 24, ang: -Math.PI / 2, chaqueta: 0x2d7dd2, pantalon: 0x333a46, pelo: 0x4a2f1b,
    frases: ['Tenemos bicicletas, motos y autos.', 'Cuando reúnas el dinero, pasa a ver los modelos.'] },
  { nombre: 'Guardabosques', tipo: 'quieto', x: -85, z: -91.5, ang: 0, chaqueta: 0x4a6b3a, pantalon: 0x5a4a35, pelo: 0x3a2a1a,
    frases: ['Hoy hay rastros nuevos cerca del bosque.', 'Más adelante podrás aceptar un trabajo de seguimiento en la estación.'] }
];

function crearNPC(d) {
  var p = crearPersonaje(d.chaqueta, d.pantalon, d.pelo, 0xf1c7a0);
  p.grupo.position.set(d.x, 0, d.z);
  escena.add(p.grupo);
  var inter = { nombre: d.nombre, verbo: 'Hablar con', pos: p.grupo.position, radio: 2.6, frases: d.frases };
  interactuables.push(inter);
  if (d.tipo === 'sentado') {
    p.cuerpo.position.y = -0.38;
    p.piernaI.rotation.x = p.piernaD.rotation.x = -1.5;
  }
  npcs.push({ g: p.grupo, p: p, tipo: d.tipo, ruta: d.ruta, i: 0, vel: d.vel || 1.5,
              ang: d.ang || 0, angBase: d.ang || 0, fase: Math.random() * 6, amp: 0, inter: inter });
}
datosNPC.slice(0, CONFIG.maxNPC).forEach(crearNPC);

function actualizarNPCs(dt) {
  npcs.forEach(function (n) {
    var g = n.g;
    var ex = g.position.x - jugador.position.x, ez = g.position.z - jugador.position.z;
    g.visible = ex * ex + ez * ez < CONFIG.distanciaNPC * CONFIG.distanciaNPC;
    if (!g.visible) return; // los NPC lejanos no se calculan

    var hablando = dialogoAbierto && dialogoActual === n.inter;
    var mueve = false;
    if (n.tipo === 'caminar' && !hablando) {
      var meta = n.ruta[n.i];
      var dx = meta[0] - g.position.x, dz = meta[1] - g.position.z;
      var d = Math.sqrt(dx * dx + dz * dz);
      if (d < 0.3) {
        n.i = (n.i + 1) % n.ruta.length;
      } else {
        g.position.x += (dx / d) * n.vel * dt;
        g.position.z += (dz / d) * n.vel * dt;
        n.ang += difAngulo(n.ang, Math.atan2(dx, dz)) * Math.min(1, 8 * dt);
        mueve = true;
      }
    }
    if (hablando) {
      n.ang += difAngulo(n.ang, Math.atan2(-ex, -ez)) * Math.min(1, 8 * dt); // mira al jugador
    } else if (n.tipo !== 'caminar') {
      n.ang += difAngulo(n.ang, n.angBase) * Math.min(1, 4 * dt);
    }
    g.rotation.y = n.ang;

    if (n.tipo !== 'sentado') {
      n.amp += ((mueve ? 0.7 : 0) - n.amp) * Math.min(1, 8 * dt);
      if (mueve) n.fase += dt * (n.vel > 2 ? 11 : 7);
      var s = Math.sin(n.fase) * n.amp;
      n.p.brazoI.rotation.x = s;
      n.p.brazoD.rotation.x = -s;
      n.p.piernaI.rotation.x = -s;
      n.p.piernaD.rotation.x = s;
    }
  });
}

// Los NPC que están de pie empujan un poco al jugador (no se los atraviesa)
function empujarNPCs(pos) {
  npcs.forEach(function (n) {
    if (n.tipo === 'sentado' || !n.g.visible) return;
    var dx = pos.x - n.g.position.x, dz = pos.z - n.g.position.z;
    var d = Math.sqrt(dx * dx + dz * dz), min = CONFIG.radioJugador + 0.4;
    if (d < min && d > 1e-6) {
      pos.x = n.g.position.x + (dx / d) * min;
      pos.z = n.g.position.z + (dz / d) * min;
    }
  });
}

function actualizarInteraccion() {
  cercano = null;
  if (!dialogoAbierto && !menuAbierto) {
    var mejor = 1e9;
    interactuables.forEach(function (it) {
      var dx = it.pos.x - jugador.position.x, dz = it.pos.z - jugador.position.z;
      var d = Math.sqrt(dx * dx + dz * dz);
      if (d < it.radio && d < mejor) { mejor = d; cercano = it; }
    });
  }
  if (cercano) {
    elAviso.textContent = 'E: ' + cercano.verbo + ' ' + cercano.nombre;
    elAviso.style.display = 'block';
  } else {
    elAviso.style.display = 'none';
  }
}

function mostrarFrase() {
  elNombre.textContent = dialogoActual.nombre;
  elTexto.textContent = dialogoActual.frases[indiceFrase];
  elHint.textContent = indiceFrase < dialogoActual.frases.length - 1 ? 'E: continuar' : 'E: cerrar';
  elDialogo.style.display = 'block';
}

function interactuar() {
  if (!jugando) return;
  if (menuAbierto) { cerrarMenu(); return; }
  if (dialogoAbierto) {
    if (indiceFrase < dialogoActual.frases.length - 1) {
      indiceFrase++;
      mostrarFrase();
    } else {
      dialogoAbierto = false;
      dialogoActual = null;
      elDialogo.style.display = 'none';
    }
  } else if (cercano && cercano.accion === 'menu') {
    abrirMenu();
  } else if (cercano) {
    dialogoActual = cercano;
    indiceFrase = 0;
    dialogoAbierto = true;
    elAviso.style.display = 'none';
    mostrarFrase();
  }
}
