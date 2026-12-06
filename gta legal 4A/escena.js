// ============================================================
// ESCENA, CÁMARA, RENDER Y LUCES
// ============================================================
var escena = new THREE.Scene();
escena.background = new THREE.Color(0x9fd6f5);
escena.fog = new THREE.Fog(0x9fd6f5, 45, 140);

var camara = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.3, 300);

var renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

escena.add(new THREE.HemisphereLight(0xffffff, 0x88aa77, 0.85));

var sol = new THREE.DirectionalLight(0xffffff, 0.7);
sol.castShadow = true;
sol.shadow.mapSize.set(1024, 1024);
sol.shadow.camera.left = -35;
sol.shadow.camera.right = 35;
sol.shadow.camera.top = 35;
sol.shadow.camera.bottom = -35;
sol.shadow.camera.far = 150;
escena.add(sol);
escena.add(sol.target);
