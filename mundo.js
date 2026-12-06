// ============================================================
// MUNDO: Ciudad del Inicio completa
// Coordenadas: x = este (+) / oeste (-), z = sur (+) / norte (-). Mapa de -112 a 112.
// Calles: principal (z = 0), avenida (x = 0) y un anillo en x = ±60 y z = ±60.
// Centro: dentro del anillo. Zona intermedia: entre 60 y 92. Periferia: más allá de 92.
// ============================================================
var colisionadores = []; // rectángulos con los que se choca
var mallas = [];         // objetos que la cámara no debe atravesar
var interactuables = []; // todo lo que se usa con la tecla E
var cacheMateriales = {};
var cacheGeo = {};

function material(color) {
  if (!cacheMateriales[color]) cacheMateriales[color] = new THREE.MeshLambertMaterial({ color: color });
  return cacheMateriales[color];
}

function geoCaja(w, h, d) {
  var k = w + '_' + h + '_' + d;
  if (!cacheGeo[k]) cacheGeo[k] = new THREE.BoxGeometry(w, h, d);
  return cacheGeo[k];
}

// Superficie plana sobre el suelo (calles, aceras, césped)
function plano(ancho, largo, color, y, x, z) {
  var m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, largo), material(color));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x || 0, y, z || 0);
  m.receiveShadow = true;
  escena.add(m);
}

// Una pieza (caja) dentro de un grupo
function parte(g, w, h, d, color, x, y, z) {
  var m = new THREE.Mesh(geoCaja(w, h, d), material(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  g.add(m);
  return m;
}

// ---------------- Calles y aceras ----------------
var LARGO_CALLE = 106;
var ACERA = 0xc4c7cc;
var CALLES_X = [{ z: -60, w: 6 }, { z: 0, w: 8 }, { z: 60, w: 6 }]; // de oeste a este
var CALLES_Z = [{ x: -60, w: 6 }, { x: 0, w: 8 }, { x: 60, w: 6 }]; // de norte a sur

plano(CONFIG.limiteMapa * 2, CONFIG.limiteMapa * 2, 0x7fc46a, 0); // suelo
CALLES_X.forEach(function (c) { plano(LARGO_CALLE * 2, c.w, 0x585d66, 0.02, 0, c.z); });
CALLES_Z.forEach(function (c) { plano(c.w, LARGO_CALLE * 2, 0x585d66, 0.02, c.x, 0); });

for (var k = -96; k <= 96; k += 8) { // rayas de la calle principal y la avenida
  if (Math.abs(k) > 6 && Math.abs(Math.abs(k) - 60) > 6) {
    plano(2.4, 0.25, 0xf2f2f2, 0.04, k, 0);
    plano(0.25, 2.4, 0xf2f2f2, 0.04, 0, k);
  }
}

function tramoAcera(a, b, centro, horizontal) {
  if (b - a < 0.5) return;
  var largo = b - a, medio = (a + b) / 2;
  if (horizontal) plano(largo, 2, ACERA, 0.05, medio, centro);
  else plano(2, largo, ACERA, 0.05, centro, medio);
}

// Aceras a los dos lados de cada calle, cortadas donde otra calle la cruza
function aceras(calles, cruces, horizontal) {
  calles.forEach(function (c) {
    var pos = horizontal ? c.z : c.x;
    [-1, 1].forEach(function (lado) {
      var centro = pos + lado * (c.w / 2 + 1), inicio = -LARGO_CALLE;
      cruces.forEach(function (o) {
        var oc = horizontal ? o.x : o.z;
        tramoAcera(inicio, oc - o.w / 2, centro, horizontal);
        inicio = oc + o.w / 2;
      });
      tramoAcera(inicio, LARGO_CALLE, centro, horizontal);
    });
  });
}
aceras(CALLES_X, CALLES_Z, true);
aceras(CALLES_Z, CALLES_X, false);

// ---------------- Edificios ----------------
var DIRECCION = { S: 0, N: Math.PI, E: Math.PI / 2, W: -Math.PI / 2 }; // hacia dónde mira la puerta

function aCss(c) { return '#' + ('000000' + c.toString(16)).slice(-6); }

function letrero(g, texto, x, y, z, ancho, fondo) {
  var c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  var cx = c.getContext('2d');
  cx.fillStyle = fondo;
  cx.fillRect(0, 0, 256, 64);
  cx.fillStyle = '#ffffff';
  cx.font = 'bold 28px Arial';
  cx.textAlign = 'center';
  cx.textBaseline = 'middle';
  cx.fillText(texto, 128, 34, 240);
  var m = new THREE.Mesh(new THREE.BoxGeometry(ancho, ancho / 4, 0.15),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }));
  m.position.set(x, y, z);
  g.add(m);
}

// Un edificio genérico. Se arma mirando al sur y luego se gira hacia donde diga "f".
// Opciones: x, z, f (S/N/E/W), w (ancho), p (fondo), h (alto), color, colorTecho,
// techo ('punta' o 'plano'), toldo (color: lo vuelve comercio), puerta ('garaje'),
// pisos (ventanas de edificio alto), texto (cartel), inter (lugar con tecla E)
function edificio(d) {
  var g = new THREE.Group();
  g.position.set(d.x, 0, d.z);
  g.rotation.y = DIRECCION[d.f || 'S'];
  var w = d.w || 8, p = d.p || w, h = d.h || 5, zf = p / 2 + 0.03;

  var cuerpo = parte(g, w, h, p, d.color, 0, h / 2, 0);
  cuerpo.receiveShadow = true;
  mallas.push(cuerpo);

  if (d.techo === 'punta') {
    var t = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, p) * 0.78, h * 0.55, 4), material(d.colorTecho || 0x8a4b2f));
    t.rotation.y = Math.PI / 4;
    t.position.y = h * 1.275;
    t.castShadow = true;
    g.add(t);
    mallas.push(t);
  } else {
    parte(g, w + 0.6, 0.4, p + 0.6, d.colorTecho || 0x6b6f76, 0, h + 0.2, 0);
  }

  var tienda = !!d.toldo;
  if (d.puerta === 'garaje') {
    var alto = Math.min(3, h - 0.6);
    parte(g, w * 0.45, alto, 0.1, 0x4a4f57, -w * 0.15, alto / 2, zf);
    parte(g, 1.1, 2.1, 0.1, 0x5b3a24, w * 0.32, 1.05, zf);
  } else {
    parte(g, 1.2, 2.2, 0.1, 0x5b3a24, tienda ? w * 0.3 : 0, 1.1, zf);
  }

  if (tienda) {
    parte(g, w * 0.5, 1.8, 0.1, 0xbfe3f5, -w * 0.18, 1.6, zf);
    parte(g, w * 0.9, 0.2, 1.8, d.toldo, 0, 2.8, p / 2 + 0.9);
  } else if (d.pisos) {
    var cols = Math.max(1, Math.floor(w / 3));
    for (var r = 0; r < d.pisos; r++) {
      for (var c = 0; c < cols; c++) {
        var vx = (c - (cols - 1) / 2) * 3;
        if (r === 0 && Math.abs(vx) < 1.2) continue; // no tapar la puerta
        parte(g, 1.4, 1.2, 0.1, 0xbfe3f5, vx, 1.8 + r * 3, zf);
      }
    }
  } else if (d.puerta !== 'garaje') {
    parte(g, 1.2, 1.1, 0.1, 0xbfe3f5, -w * 0.3, h * 0.6, zf);
    parte(g, 1.2, 1.1, 0.1, 0xbfe3f5, w * 0.3, h * 0.6, zf);
  }

  if (d.texto) letrero(g, d.texto, 0, h - 0.8, zf + 0.12, Math.min(w * 0.7, 6), d.colorCartel || (d.toldo ? aCss(d.toldo) : '#33415c'));

  var gira = (d.f === 'E' || d.f === 'W');
  colisionadores.push({
    minX: d.x - (gira ? p : w) / 2, maxX: d.x + (gira ? p : w) / 2,
    minZ: d.z - (gira ? w : p) / 2, maxZ: d.z + (gira ? w : p) / 2
  });
  escena.add(g);
  g.updateMatrixWorld(true);

  if (d.inter) {
    interactuables.push({
      nombre: d.inter.nombre, verbo: 'Entrar a', radio: 4.2, frases: d.inter.frases || [],
      menu: d.inter.menu, accion: d.inter.menu ? 'menu' : null,
      pos: g.localToWorld(new THREE.Vector3(0, 0, d.interDist || (p / 2 + 2)))
    });
  }
  return g;
}

// ---- Comida de cada local (precio y cuánto recupera de hambre) ----
function comidas(lista) {
  return lista.map(function (a) { return { nombre: a[0], tam: a[1], precio: a[2], hambre: a[3] }; });
}
var COMIDAS = {
  cafe: comidas([['Galletita', 'pequeña', 3, 10], ['Sándwich', 'normal', 8, 30], ['Combo grande', 'grande', 15, 55]]),
  diner: comidas([['Papas fritas', 'pequeña', 4, 12], ['Hamburguesa', 'normal', 10, 35], ['Plato del día', 'grande', 18, 60]]),
  cocina: comidas([['Ensalada', 'pequeña', 5, 14], ['Pasta', 'normal', 11, 36], ['Menú completo', 'grande', 19, 62]]),
  mercado: comidas([['Manzana', 'pequeña', 2, 8], ['Comida preparada', 'normal', 7, 28], ['Bandeja familiar', 'grande', 14, 52]])
};

// Comercio: si le pasas frases (o menú) tiene interacción; si no, es solo decoración
function local(x, z, f, w, h, color, toldo, texto, frases, menu) {
  return edificio({ x: x, z: z, f: f, w: w, p: 8, h: h, color: color, toldo: toldo, texto: texto,
    inter: frases ? { nombre: texto, frases: frases, menu: menu } : null });
}

// Casas: los colores y tamaños cambian solos para que no se vean todas iguales
var PAL_PARED = [0xe8b87a, 0xf2e2a0, 0xc9e4c5, 0xf4c1c1, 0xd9c7f0, 0xb8d8e8, 0xf5c9a0, 0xe0e0b8];
var PAL_TECHO = [0xb04a3a, 0x4a6fa5, 0x8a4b2f, 0x5a5a6e, 0x6a4b8a, 0x3d5a80, 0x7a4a2a, 0x9a3b3b];
var nCasas = 0;
function casa(x, z, f) {
  var i = nCasas++;
  edificio({ x: x, z: z, f: f, w: 7 + (i % 3), h: 5 + (i % 3), color: PAL_PARED[i % 8],
    colorTecho: PAL_TECHO[(i * 3) % 8], techo: 'punta' });
}

function galpon(x, z, f) {
  edificio({ x: x, z: z, f: f, w: 14, p: 9, h: 5, color: 0xb9b2a5, colorTecho: 0x6b6f76, puerta: 'garaje' });
}

function gasolinera(x, z, f) {
  var g = edificio({ x: x, z: z, f: f, w: 7, p: 4, h: 3.4, color: 0xeeeeee, colorTecho: 0xd24b3a,
    texto: 'Gasolinera', colorCartel: '#b03a2e', interDist: 6.5,
    inter: { nombre: 'Gasolinera', frases: ['Gasolinera.', 'Cuando tengas un vehículo vas a poder cargar combustible acá.'] } });
  var zc = 6.5;
  parte(g, 11, 0.4, 6, 0xd24b3a, 0, 4.4, zc);
  [[-5, zc - 2.6], [5, zc - 2.6], [-5, zc + 2.6], [5, zc + 2.6]].forEach(function (q) {
    parte(g, 0.3, 4.4, 0.3, 0x888888, q[0], 2.2, q[1]);
  });
  [-2, 2].forEach(function (px) {
    parte(g, 0.7, 1.5, 0.5, 0xcc3333, px, 0.75, zc);
    var wp = g.localToWorld(new THREE.Vector3(px, 0, zc));
    colisionadores.push({ minX: wp.x - 0.5, maxX: wp.x + 0.5, minZ: wp.z - 0.5, maxZ: wp.z + 0.5 });
  });
}

// ---------------- CENTRO (14 edificios, 7 con interacción) ----------------
// Norte de la calle principal (miran al sur)
local(-46, -13, 'S', 10, 4.5, 0xf2c4d0, 0x9b59b6, 'Moda Urbana', ['Bienvenido a Moda Urbana.', 'Muy pronto vas a poder renovar tu ropa acá.']);
local(-30, -13, 'S', 10, 4.5, 0xd6e9f8, 0x2d7dd2, 'Bici Centro', ['Bici Centro: bicicletas para ir a todos lados.', 'Todavía estamos armando el catálogo. Vuelve más adelante.']);
edificio({ x: -14, z: -13, f: 'S', w: 9, p: 8, h: 10, color: 0xd8dde6, pisos: 3, colorTecho: 0x6b6f76 });
local(14, -13, 'S', 10, 4.5, 0xf4d8a8, 0xc0392b, 'Cafetería Sol', [], COMIDAS.cafe);
local(30, -13, 'S', 10, 5, 0xcfe8d5, 0x2e8b57, 'Supermercado', [], COMIDAS.mercado);
local(46, -13, 'S', 10, 4.5, 0xe8e0f0, 0x555555, 'Oficina de empleos', ['Oficina de empleos.', 'Muy pronto vas a poder aceptar trabajos acá.']);
// Sur de la calle principal (miran al norte)
local(-46, 13, 'N', 10, 4.5, 0xf6d7b0, 0xb5651d, 'Diner Sunset', [], COMIDAS.diner);
local(14, 13, 'N', 10, 4.5, 0xdff0d0, 0x3a7d44, 'Cocina del Parque', [], COMIDAS.cocina);
casa(30, 13, 'N');
casa(46, 13, 'N');
// Junto a la avenida
casa(-14, -32, 'E');
casa(14, -32, 'W');
casa(14, 32, 'W');
casa(46, -32, 'S');

// Parque (suroeste del centro)
var PX = -24, PZ = 24;
plano(24, 24, 0x93d97c, 0.04, PX, PZ);
plano(3, 24, 0xe3d3a8, 0.06, PX, PZ);
plano(24, 3, 0xe3d3a8, 0.06, PX, PZ);
var fuenteBase = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.5, 12), material(0x9aa0a6));
fuenteBase.position.set(PX, 0.25, PZ);
var fuenteAgua = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 0.1, 12), material(0x6ec6ef));
fuenteAgua.position.set(PX, 0.52, PZ);
var fuenteChorro = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 1.6, 8), material(0x9aa0a6));
fuenteChorro.position.set(PX, 1.2, PZ);
fuenteBase.castShadow = fuenteChorro.castShadow = true;
escena.add(fuenteBase, fuenteAgua, fuenteChorro);
colisionadores.push({ minX: PX - 2.4, maxX: PX + 2.4, minZ: PZ - 2.4, maxZ: PZ + 2.4 });

// Banco de parque. frente: 1 mira al sur, -1 mira al norte
function banco(x, z, frente) {
  var g = new THREE.Group();
  parte(g, 2, 0.12, 0.6, 0x8a5a33, x, 0.4, z);
  parte(g, 2, 0.5, 0.1, 0x8a5a33, x, 0.75, z - frente * 0.3);
  parte(g, 0.1, 0.4, 0.5, 0x555555, x - 0.8, 0.2, z);
  parte(g, 0.1, 0.4, 0.5, 0x555555, x + 0.8, 0.2, z);
  escena.add(g);
  colisionadores.push({ minX: x - 1, maxX: x + 1, minZ: z - 0.4, maxZ: z + 0.4 });
}
banco(PX - 5, PZ + 3.5, -1);
banco(PX + 5, PZ + 3.5, -1);
banco(PX - 5, PZ - 3.5, 1);
banco(PX + 5, PZ - 3.5, 1);

// ---------------- ZONA INTERMEDIA (20 edificios, 7 con interacción) ----------------
// Este (miran al oeste)
casa(71, -48, 'W');
edificio({ x: 71, z: -34, f: 'W', w: 12, p: 9, h: 5, color: 0xb7bcc4, colorTecho: 0x555a63, puerta: 'garaje', texto: 'Taller Dan',
  inter: { nombre: 'Taller Dan', frases: ['Taller Dan: reparaciones y mejoras.', 'Cuando tengas vehículo, aquí lo ponemos a punto.'] } });
casa(71, -20, 'W');
edificio({ x: 71, z: 20, f: 'W', w: 14, p: 10, h: 5, color: 0xe8eef5, toldo: 0x2d7dd2, texto: 'AutoPlaza',
  inter: { nombre: 'AutoPlaza', frases: ['AutoPlaza: concesionario.', 'Pronto tendremos bicicletas, motos y autos a la venta.'] } });
casa(71, 34, 'W');
casa(71, 48, 'W');
// Oeste (miran al este)
casa(-71, -48, 'E');
local(-71, -34, 'E', 10, 4.5, 0xf3dcc0, 0x8b5a2b, 'Café Aurora', [], COMIDAS.cafe);
casa(-71, -20, 'E');
edificio({ x: -71, z: 20, f: 'E', w: 12, p: 9, h: 5, color: 0xc7b8a8, colorTecho: 0x555a63, puerta: 'garaje', texto: 'Taller Express',
  inter: { nombre: 'Taller Express', frases: ['Taller Express: servicio rápido.', 'Todavía estamos abriendo las puertas. Vuelve pronto.'] } });
casa(-71, 34, 'E');
local(-71, 48, 'E', 10, 4.5, 0xe6e6d0, 0x7a6a3a, 'Suministros del Hogar', ['Suministros del Hogar.', 'Herramientas y repuestos: muy pronto en estantes.']);
// Norte (miran al sur)
edificio({ x: -40, z: -71, f: 'S', w: 16, p: 10, h: 5.5, color: 0xf5e6c8, toldo: 0x2d9d8f, texto: 'Centro Comunitario',
  inter: { nombre: 'Centro Comunitario', frases: ['Centro Comunitario.', 'Aquí habrá actividades para todo el barrio.'] } });
casa(-20, -71, 'S');
casa(20, -71, 'S');
gasolinera(40, -78, 'S');
// Sur (miran al norte)
casa(-40, 71, 'N');
casa(-20, 71, 'N');
casa(20, 71, 'N');
casa(40, 71, 'N');

// ---------------- PERIFERIA (16 estructuras, 4 con interacción) ----------------
edificio({ x: -85, z: -98, f: 'S', w: 9, p: 9, h: 4, color: 0x9c6b3f, colorTecho: 0x2f5d3a, techo: 'punta', texto: 'Guardabosques', colorCartel: '#2f5d3a',
  inter: { nombre: 'Estación de guardabosques', frases: ['Estación de guardabosques.', 'Aquí se aceptarán los trabajos de seguimiento de fauna.'] } });
edificio({ x: -45, z: -98, f: 'S', w: 12, p: 9, h: 4.5, color: 0xcfd6c0, colorTecho: 0x4a5d3a, toldo: 0x3f7d4a, texto: 'Rastreo de Fauna',
  inter: { nombre: 'Centro de rastreo de fauna', frases: ['Centro de rastreo y observación de fauna.', 'Aquí se registran huellas y avistamientos. Muy pronto habrá tareas.'] } });
[-25, 25, 45, 80].forEach(function (x) { galpon(x, -98, 'S'); });
edificio({ x: -85, z: 98, f: 'N', w: 9, p: 9, h: 4, color: 0xb98a5a, colorTecho: 0x3d6b4a, techo: 'punta', texto: 'Visitantes', colorCartel: '#3d6b4a',
  inter: { nombre: 'Centro de visitantes', frases: ['Centro de visitantes y campamento.', 'Pronto podrás conseguir un lugar para acampar.'] } });
edificio({ x: -45, z: 98, f: 'N', w: 11, p: 8, h: 4, color: 0xc9a77a, toldo: 0x7a4a2a, texto: 'Tienda Rural',
  inter: { nombre: 'Tienda Rural', frases: ['Tienda de suministros rurales.', 'Aquí venderemos cosas para el campo y el bosque.'] } });
[-25, 25, 45, 80].forEach(function (x) { galpon(x, 98, 'N'); });
galpon(98, -45, 'W');
galpon(98, 45, 'W');
galpon(-98, -45, 'E');
galpon(-98, 45, 'E');

// Campamento: carpas y fogata
function carpa(x, z, color) {
  var c = new THREE.Mesh(new THREE.ConeGeometry(1.7, 2.2, 4), material(color));
  c.rotation.y = Math.PI / 4;
  c.position.set(x, 1.1, z);
  c.castShadow = true;
  escena.add(c);
  colisionadores.push({ minX: x - 1.3, maxX: x + 1.3, minZ: z - 1.3, maxZ: z + 1.3 });
}
carpa(-92, 86, 0xd9822b);
carpa(-85, 84, 0x3c9ba8);
carpa(-78, 86, 0xc0392b);
var leña = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.3, 6), material(0x5b3a24));
leña.position.set(-85, 0.15, 90);
var llama = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.9, 5), material(0xf08a24));
llama.position.set(-85, 0.7, 90);
escena.add(leña, llama);

// ---------------- Árboles ----------------
var GEO_TRONCO = new THREE.CylinderGeometry(0.25, 0.3, 1.4, 6);
var GEO_COPA = new THREE.ConeGeometry(1.5, 3.2, 6);
function arbol(x, z) {
  var tronco = new THREE.Mesh(GEO_TRONCO, material(0x7a5230));
  tronco.position.set(x, 0.7, z);
  tronco.castShadow = true;
  escena.add(tronco);
  var copa = new THREE.Mesh(GEO_COPA, material(Math.round(x + z) % 2 ? 0x3f8f4a : 0x4a9d54));
  copa.position.set(x, 3, z);
  copa.castShadow = true;
  escena.add(copa);
  mallas.push(copa);
  colisionadores.push({ minX: x - 0.35, maxX: x + 0.35, minZ: z - 0.35, maxZ: z + 0.35 });
}

var semilla = 20260;
function aleatorio() { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; }
function bosque(x1, x2, z1, z2, cantidad) {
  for (var i = 0; i < cantidad; i++) arbol(x1 + aleatorio() * (x2 - x1), z1 + aleatorio() * (z2 - z1));
}

[[-10.5, -10.5], [10.5, -10.5], [-10.5, 10.5], [10.5, 10.5]].forEach(function (q) { arbol(PX + q[0], PZ + q[1]); });
[-52, -38, -22, -8, 8, 24, 40, 54].forEach(function (x) { arbol(x, -7.5); arbol(x, 7.5); });
bosque(-108, -92, -92, -66, 12);   // bosque noroeste
bosque(90, 108, -92, -66, 10);     // bosque noreste
bosque(-108, -92, 66, 92, 12);     // bosque suroeste (junto al campamento)
bosque(90, 108, 66, 92, 10);       // bosque sureste

escena.updateMatrixWorld(true);
