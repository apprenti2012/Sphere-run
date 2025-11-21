// Variables globales
let scene, camera, renderer, player;
let obstacles = [];
let gameSpeed = 0.1;
let score = 0;
let gameActive = false;
let animationId;
let playerVelocity = { x: 0, y: 0 };
let isJumping = false;
const keys = {};

// Détection du type d'appareil
const isMobile = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

// Initialisation du jeu
function init() {
    // Scène
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.Fog(0x87ceeb, 10, 50);

    // Caméra
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 5, 10);
    camera.lookAt(0, 0, 0);

    // Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.domElement.style.position = 'fixed';
    renderer.domElement.style.top = '0';
    renderer.domElement.style.left = '0';
    renderer.domElement.style.zIndex = '1';
    document.body.appendChild(renderer.domElement);

    // Lumières
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 10, 5);
    directionalLight.castShadow = true;
    scene.add(directionalLight);

    // Sol
    const groundGeometry = new THREE.PlaneGeometry(20, 100);
    const groundMaterial = new THREE.MeshStandardMaterial({ color: 0x228b22 });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Joueur
    const playerGeometry = new THREE.SphereGeometry(0.5, 32, 32);
    const playerMaterial = new THREE.MeshStandardMaterial({ color: 0xff4444 });
    player = new THREE.Mesh(playerGeometry, playerMaterial);
    player.position.set(0, 0.5, 0);
    player.castShadow = true;
    scene.add(player);

    // Événements clavier (desktop)
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('resize', onWindowResize);
    
    // Toujours initialiser les contrôles tactiles (ils seront cachés sur desktop via CSS)
    initTouchControls();
    
    // Rendre une première frame pour afficher la scène
    renderer.render(scene, camera);
}

// Gestion des touches (clavier)
function handleKeyDown(e) {
    keys[e.key] = true;
    if (e.key === ' ' && !isJumping && gameActive) {
        e.preventDefault();
        jump();
    }
}

function handleKeyUp(e) {
    keys[e.key] = false;
}

// Initialisation des contrôles tactiles
function initTouchControls() {
    const leftBtn = document.getElementById('leftBtn');
    const rightBtn = document.getElementById('rightBtn');
    const jumpBtn = document.getElementById('jumpBtn');
    
    // Bouton gauche - touch events
    leftBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        keys['ArrowLeft'] = true;
    }, { passive: false });
    
    leftBtn.addEventListener('touchend', (e) => {
        e.preventDefault();
        keys['ArrowLeft'] = false;
    }, { passive: false });
    
    leftBtn.addEventListener('touchcancel', (e) => {
        e.preventDefault();
        keys['ArrowLeft'] = false;
    }, { passive: false });
    
    // Support souris aussi (pour debug)
    leftBtn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        keys['ArrowLeft'] = true;
    });
    
    leftBtn.addEventListener('mouseup', (e) => {
        e.preventDefault();
        keys['ArrowLeft'] = false;
    });
    
    // Bouton droite - touch events
    rightBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        keys['ArrowRight'] = true;
    }, { passive: false });
    
    rightBtn.addEventListener('touchend', (e) => {
        e.preventDefault();
        keys['ArrowRight'] = false;
    }, { passive: false });
    
    rightBtn.addEventListener('touchcancel', (e) => {
        e.preventDefault();
        keys['ArrowRight'] = false;
    }, { passive: false });
    
    // Support souris aussi
    rightBtn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        keys['ArrowRight'] = true;
    });
    
    rightBtn.addEventListener('mouseup', (e) => {
        e.preventDefault();
        keys['ArrowRight'] = false;
    });
    
    // Bouton saut - touch events
    jumpBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (!isJumping && gameActive) {
            jump();
        }
    }, { passive: false });
    
    // Support souris aussi
    jumpBtn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        if (!isJumping && gameActive) {
            jump();
        }
    });
    
    // Empêcher le scroll et autres gestes sur mobile
    document.body.addEventListener('touchmove', (e) => {
        if (gameActive) {
            e.preventDefault();
        }
    }, { passive: false });
    
    // Empêcher le menu contextuel
    document.addEventListener('contextmenu', (e) => {
        if (gameActive) {
            e.preventDefault();
        }
    });
}

// Fonction de saut
function jump() {
    playerVelocity.y = 0.3;
    isJumping = true;
}

// Redimensionnement de la fenêtre
function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// Création d'obstacles
function createObstacle() {
    const size = Math.random() * 1 + 0.5;
    const geometry = new THREE.BoxGeometry(size, size, size);
    const material = new THREE.MeshStandardMaterial({ color: 0x8b4513 });
    const obstacle = new THREE.Mesh(geometry, material);
    
    obstacle.position.set(
        (Math.random() - 0.5) * 6,
        size / 2,
        -30
    );
    obstacle.castShadow = true;
    scene.add(obstacle);
    obstacles.push(obstacle);
}

// Détection de collision
function checkCollision(obj1, obj2) {
    const distance = obj1.position.distanceTo(obj2.position);
    return distance < 1;
}

// Mise à jour du score
function updateScore(points) {
    score += points;
    document.getElementById('score').textContent = score;
}

// Boucle d'animation
function animate() {
    if (!gameActive) return;

    animationId = requestAnimationFrame(animate);

    // Mouvement du joueur (fonctionne avec clavier ET tactile)
    if (keys['ArrowLeft'] && player.position.x > -8) {
        player.position.x -= 0.2;
    }
    if (keys['ArrowRight'] && player.position.x < 8) {
        player.position.x += 0.2;
    }

    // Gravité et saut
    playerVelocity.y -= 0.02;
    player.position.y += playerVelocity.y;

    if (player.position.y <= 0.5) {
        player.position.y = 0.5;
        playerVelocity.y = 0;
        isJumping = false;
    }

    // Déplacer obstacles
    for (let i = obstacles.length - 1; i >= 0; i--) {
        const obstacle = obstacles[i];
        obstacle.position.z += gameSpeed;

        // Vérifier collision
        if (checkCollision(player, obstacle)) {
            gameOver();
            return;
        }

        // Retirer obstacles hors de vue
        if (obstacle.position.z > 15) {
            scene.remove(obstacle);
            obstacles.splice(i, 1);
            updateScore(10);
        }
    }

    // Créer nouveaux obstacles
    if (Math.random() < 0.02) {
        createObstacle();
    }

    // Augmenter difficulté
    gameSpeed += 0.00005;

    // Caméra suit le joueur
    camera.position.x = player.position.x * 0.3;

    renderer.render(scene, camera);
}

// Démarrer le jeu
function startGame() {
    document.getElementById('startMenu').classList.add('hidden');
    document.getElementById('ui').classList.remove('hidden');
    
    // Toujours afficher les contrôles (CSS les cachera sur desktop si besoin)
    document.getElementById('controls').classList.remove('hidden');
    
    gameActive = true;
    score = 0;
    gameSpeed = 0.1;
    updateScore(0);
    animate();
}

// Game Over
function gameOver() {
    gameActive = false;
    cancelAnimationFrame(animationId);
    document.getElementById('finalScore').textContent = score;
    document.getElementById('gameOverMenu').classList.remove('hidden');
    
    // Cacher les contrôles tactiles
    document.getElementById('controls').classList.add('hidden');
}

// Redémarrer le jeu
function restartGame() {
    // Nettoyer obstacles
    obstacles.forEach(obstacle => scene.remove(obstacle));
    obstacles = [];
    
    // Réinitialiser joueur
    player.position.set(0, 0.5, 0);
    playerVelocity = { x: 0, y: 0 };
    isJumping = false;
    
    // Réinitialiser les touches
    Object.keys(keys).forEach(key => keys[key] = false);
    
    // Cacher menu game over
    document.getElementById('gameOverMenu').classList.add('hidden');
    
    // Redémarrer
    startGame();
}

// Initialiser au chargement
window.addEventListener('DOMContentLoaded', () => {
    console.log('Initialisation du jeu...');
    
    // Vérifier que Three.js est chargé
    if (typeof THREE === 'undefined') {
        console.error('THREE.js n\'est pas chargé !');
        alert('Erreur : Three.js n\'a pas pu être chargé. Vérifiez votre connexion internet.');
        return;
    }
    
    init();
    console.log('Jeu initialisé !');
});