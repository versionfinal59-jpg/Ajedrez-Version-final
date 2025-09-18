/**
 * IA: Visualis3D - Controla cámara, animación y efectos 3D
 * Especialista en visualización tridimensional y efectos gráficos
 */
class Visualis3D {
  constructor() {
    this.name = 'Visualis3D';
    this.description = 'Controla cámara, animación y efectos 3D. Maneja la visualización tridimensional del tablero y las piezas.';
    this.style = 'visual';
    
    // Configuración de cámara
    this.cameraConfig = {
      defaultPosition: { x: 0, y: 10, z: 8 },
      defaultTarget: { x: 0, y: 0, z: 0 },
      minDistance: 5,
      maxDistance: 20,
      minPolarAngle: Math.PI / 6,      // 30 grados
      maxPolarAngle: Math.PI * 5 / 6,  // 150 grados
      rotationSpeed: 0.5,
      zoomSpeed: 0.8,
      panSpeed: 0.3,
      autoRotate: false,
      autoRotateSpeed: 1.0
    };
    
    // Configuración de animaciones
    this.animationConfig = {
      moveTransition: {
        duration: 800,
        easing: 'easeInOutQuart',
        height: 2
      },
      captureAnimation: {
        duration: 600,
        fadeOutTime: 300,
        explosionEffect: true
      },
      specialMoves: {
        castling: { duration: 1200, delay: 400 },
        promotion: { duration: 1000, sparkleEffect: true },
        enPassant: { duration: 900, highlightCapture: true }
      },
      boardEffects: {
        checkEffect: true,
        lastMoveHighlight: true,
        possibleMovesGlow: true,
        threatIndicator: true
      }
    };
    
    // Configuración de iluminación
    this.lightingConfig = {
      ambient: { color: 0x404040, intensity: 0.4 },
      directional: { 
        color: 0xffffff, 
        intensity: 0.8,
        position: { x: 5, y: 10, z: 5 },
        castShadow: true
      },
      point: {
        color: 0xffffff,
        intensity: 0.3,
        position: { x: 0, y: 8, z: 0 },
        distance: 20
      }
    };
    
    // Configuración de materiales
    this.materialConfig = {
      board: {
        lightSquares: { color: 0xf0d9b5, roughness: 0.3, metalness: 0.1 },
        darkSquares: { color: 0xb58863, roughness: 0.3, metalness: 0.1 }
      },
      pieces: {
        white: { 
          color: 0xffffff, 
          roughness: 0.2, 
          metalness: 0.8,
          emissive: 0x000000
        },
        black: { 
          color: 0x2c2c2c, 
          roughness: 0.2, 
          metalness: 0.8,
          emissive: 0x000000
        }
      },
      effects: {
        glow: { color: 0x00ff00, intensity: 0.5 },
        highlight: { color: 0xffff00, intensity: 0.7 },
        danger: { color: 0xff0000, intensity: 0.8 }
      }
    };
  }

  /**
   * Inicializa el sistema 3D
   * @param {Object} container - Contenedor DOM para el renderizado
   * @param {Object} options - Opciones de configuración
   * @returns {Object} Referencias a los componentes 3D
   */
  initialize3DSystem(container, options = {}) {
    const config = { ...this.getDefaultConfig(), ...options };
    
    // Crear escena, cámara y renderizador
    const scene = this.createScene();
    const camera = this.createCamera(container, config.cameraPreset);
    const renderer = this.createRenderer(container);
    
    // Configurar iluminación
    const lights = this.setupLighting(scene);
    
    // Crear controles de cámara
    const controls = this.createCameraControls(camera, renderer.domElement);
    
    // Crear el tablero y las piezas
    const board = this.create3DBoard(scene);
    const pieces = this.create3DPieces(scene);
    
    // Configurar efectos post-procesamiento
    const postProcessing = this.setupPostProcessing(scene, camera, renderer);
    
    return {
      scene,
      camera,
      renderer,
      controls,
      lights,
      board,
      pieces,
      postProcessing,
      animate: this.createAnimationLoop(renderer, scene, camera, controls, postProcessing)
    };
  }

  /**
   * Crea la escena 3D
   * @returns {THREE.Scene} Escena configurada
   */
  createScene() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a2e);
    scene.fog = new THREE.Fog(0x1a1a2e, 10, 50);
    
    return scene;
  }

  /**
   * Crea y configura la cámara
   * @param {HTMLElement} container - Contenedor DOM
   * @param {String} preset - Preset de cámara
   * @returns {THREE.PerspectiveCamera} Cámara configurada
   */
  createCamera(container, preset = 'default') {
    const aspect = container.clientWidth / container.clientHeight;
    const camera = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000);
    
    this.applyCameraPreset(camera, preset);
    
    return camera;
  }

  /**
   * Aplica un preset de cámara
   * @param {THREE.PerspectiveCamera} camera - Cámara a configurar
   * @param {String} preset - Nombre del preset
   */
  applyCameraPreset(camera, preset) {
    const presets = {
      default: { x: 0, y: 10, z: 8 },
      topDown: { x: 0, y: 15, z: 0.1 },
      sideView: { x: 12, y: 5, z: 0 },
      closeup: { x: 0, y: 6, z: 4 },
      dramatic: { x: -8, y: 12, z: -8 },
      cinematic: { x: 5, y: 8, z: 10 }
    };
    
    const position = presets[preset] || presets.default;
    camera.position.set(position.x, position.y, position.z);
    camera.lookAt(0, 0, 0);
  }

  /**
   * Crea el renderizador WebGL
   * @param {HTMLElement} container - Contenedor DOM
   * @returns {THREE.WebGLRenderer} Renderizador configurado
   */
  createRenderer(container) {
    const renderer = new THREE.WebGLRenderer({ 
      antialias: true, 
      alpha: true,
      powerPreference: "high-performance"
    });
    
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    
    container.appendChild(renderer.domElement);
    
    return renderer;
  }

  /**
   * Configura la iluminación de la escena
   * @param {THREE.Scene} scene - Escena 3D
   * @returns {Object} Referencias a las luces
   */
  setupLighting(scene) {
    const lights = {};
    
    // Luz ambiental
    lights.ambient = new THREE.AmbientLight(
      this.lightingConfig.ambient.color,
      this.lightingConfig.ambient.intensity
    );
    scene.add(lights.ambient);
    
    // Luz direccional principal
    lights.directional = new THREE.DirectionalLight(
      this.lightingConfig.directional.color,
      this.lightingConfig.directional.intensity
    );
    const dirPos = this.lightingConfig.directional.position;
    lights.directional.position.set(dirPos.x, dirPos.y, dirPos.z);
    lights.directional.castShadow = true;
    
    // Configurar sombras
    lights.directional.shadow.mapSize.width = 2048;
    lights.directional.shadow.mapSize.height = 2048;
    lights.directional.shadow.camera.near = 0.1;
    lights.directional.shadow.camera.far = 50;
    lights.directional.shadow.camera.left = -10;
    lights.directional.shadow.camera.right = 10;
    lights.directional.shadow.camera.top = 10;
    lights.directional.shadow.camera.bottom = -10;
    
    scene.add(lights.directional);
    
    // Luz puntual adicional
    lights.point = new THREE.PointLight(
      this.lightingConfig.point.color,
      this.lightingConfig.point.intensity,
      this.lightingConfig.point.distance
    );
    const pointPos = this.lightingConfig.point.position;
    lights.point.position.set(pointPos.x, pointPos.y, pointPos.z);
    scene.add(lights.point);
    
    return lights;
  }

  /**
   * Crea controles de cámara interactivos
   * @param {THREE.PerspectiveCamera} camera - Cámara
   * @param {HTMLElement} domElement - Elemento DOM
   * @returns {THREE.OrbitControls} Controles configurados
   */
  createCameraControls(camera, domElement) {
    const controls = new THREE.OrbitControls(camera, domElement);
    
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.screenSpacePanning = false;
    
    controls.minDistance = this.cameraConfig.minDistance;
    controls.maxDistance = this.cameraConfig.maxDistance;
    controls.minPolarAngle = this.cameraConfig.minPolarAngle;
    controls.maxPolarAngle = this.cameraConfig.maxPolarAngle;
    
    controls.rotateSpeed = this.cameraConfig.rotationSpeed;
    controls.zoomSpeed = this.cameraConfig.zoomSpeed;
    controls.panSpeed = this.cameraConfig.panSpeed;
    
    controls.autoRotate = this.cameraConfig.autoRotate;
    controls.autoRotateSpeed = this.cameraConfig.autoRotateSpeed;
    
    return controls;
  }

  /**
   * Crea el tablero 3D
   * @param {THREE.Scene} scene - Escena 3D
   * @returns {Object} Referencia al tablero
   */
  create3DBoard(scene) {
    const boardGroup = new THREE.Group();
    const squares = [];
    
    const squareSize = 1;
    const boardSize = 8;
    const startX = -boardSize / 2 + squareSize / 2;
    const startZ = -boardSize / 2 + squareSize / 2;
    
    // Crear casillas del tablero
    for (let row = 0; row < 8; row++) {
      squares[row] = [];
      for (let col = 0; col < 8; col++) {
        const isLight = (row + col) % 2 === 0;
        const square = this.createSquare(isLight);
        
        square.position.set(
          startX + col * squareSize,
          0,
          startZ + row * squareSize
        );
        
        square.userData = { row, col, isLight };
        squares[row][col] = square;
        boardGroup.add(square);
      }
    }
    
    // Crear bordes del tablero
    const border = this.createBoardBorder();
    boardGroup.add(border);
    
    // Añadir coordinadas del tablero
    const coordinates = this.createBoardCoordinates();
    boardGroup.add(coordinates);
    
    scene.add(boardGroup);
    
    return { group: boardGroup, squares, border, coordinates };
  }

  /**
   * Crea una casilla del tablero
   * @param {Boolean} isLight - Si es casilla clara
   * @returns {THREE.Mesh} Casilla 3D
   */
  createSquare(isLight) {
    const geometry = new THREE.BoxGeometry(1, 0.1, 1);
    const config = isLight ? 
      this.materialConfig.board.lightSquares : 
      this.materialConfig.board.darkSquares;
      
    const material = new THREE.MeshLambertMaterial({
      color: config.color,
      roughness: config.roughness,
      metalness: config.metalness
    });
    
    const square = new THREE.Mesh(geometry, material);
    square.receiveShadow = true;
    
    return square;
  }

  /**
   * Crea las piezas 3D
   * @param {THREE.Scene} scene - Escena 3D
   * @returns {Object} Referencias a las piezas
   */
  create3DPieces(scene) {
    const piecesGroup = new THREE.Group();
    const pieces = {};
    
    // Cargar modelos de piezas (simulado)
    const pieceModels = this.loadPieceModels();
    
    // Configuración inicial de piezas
    const initialSetup = this.getInitialPieceSetup();
    
    for (const pieceInfo of initialSetup) {
      const piece = this.createPiece(pieceInfo.type, pieceInfo.color, pieceModels);
      piece.position.set(
        pieceInfo.position.x,
        pieceInfo.position.y,
        pieceInfo.position.z
      );
      
      piece.userData = {
        type: pieceInfo.type,
        color: pieceInfo.color,
        square: pieceInfo.square
      };
      
      pieces[pieceInfo.id] = piece;
      piecesGroup.add(piece);
    }
    
    scene.add(piecesGroup);
    
    return { group: piecesGroup, pieces };
  }

  /**
   * Anima un movimiento de pieza
   * @param {Object} piece - Pieza a animar
   * @param {Object} fromPosition - Posición inicial
   * @param {Object} toPosition - Posición final
   * @param {Object} options - Opciones de animación
   * @returns {Promise} Promesa que se resuelve al completar la animación
   */
  animateMove(piece, fromPosition, toPosition, options = {}) {
    return new Promise((resolve) => {
      const config = { ...this.animationConfig.moveTransition, ...options };
      
      // Crear tween de animación
      const startPosition = { ...fromPosition };
      const endPosition = { ...toPosition };
      
      // Añadir altura durante el movimiento
      const midPosition = {
        x: (startPosition.x + endPosition.x) / 2,
        y: Math.max(startPosition.y, endPosition.y) + config.height,
        z: (startPosition.z + endPosition.z) / 2
      };
      
      // Primera parte: subir
      new TWEEN.Tween(piece.position)
        .to(midPosition, config.duration / 2)
        .easing(TWEEN.Easing.Quadratic.Out)
        .onComplete(() => {
          // Segunda parte: bajar
          new TWEEN.Tween(piece.position)
            .to(endPosition, config.duration / 2)
            .easing(TWEEN.Easing.Quadratic.In)
            .onComplete(() => {
              resolve();
            })
            .start();
        })
        .start();
      
      // Opcional: rotación durante el movimiento
      if (config.rotate) {
        new TWEEN.Tween(piece.rotation)
          .to({ y: piece.rotation.y + Math.PI * 2 }, config.duration)
          .easing(TWEEN.Easing.Linear.None)
          .start();
      }
    });
  }

  /**
   * Anima una captura
   * @param {Object} capturedPiece - Pieza capturada
   * @param {Object} options - Opciones de animación
   * @returns {Promise} Promesa que se resuelve al completar la animación
   */
  animateCapture(capturedPiece, options = {}) {
    return new Promise((resolve) => {
      const config = { ...this.animationConfig.captureAnimation, ...options };
      
      // Efecto de explosión si está habilitado
      if (config.explosionEffect) {
        this.createExplosionEffect(capturedPiece.position);
      }
      
      // Animación de desvanecimiento
      new TWEEN.Tween(capturedPiece.material)
        .to({ opacity: 0 }, config.fadeOutTime)
        .easing(TWEEN.Easing.Cubic.Out)
        .onComplete(() => {
          capturedPiece.visible = false;
          resolve();
        })
        .start();
      
      // Animación de escala
      new TWEEN.Tween(capturedPiece.scale)
        .to({ x: 0.1, y: 0.1, z: 0.1 }, config.duration)
        .easing(TWEEN.Easing.Back.In)
        .start();
    });
  }

  /**
   * Crea efecto de explosión
   * @param {THREE.Vector3} position - Posición del efecto
   */
  createExplosionEffect(position) {
    const particleCount = 20;
    const particles = new THREE.Group();
    
    for (let i = 0; i < particleCount; i++) {
      const particle = new THREE.Mesh(
        new THREE.SphereGeometry(0.05),
        new THREE.MeshBasicMaterial({ 
          color: 0xff6600,
          transparent: true,
          opacity: 0.8
        })
      );
      
      particle.position.copy(position);
      
      // Velocidad aleatoria
      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 4,
        Math.random() * 3 + 1,
        (Math.random() - 0.5) * 4
      );
      
      particle.userData = { velocity };
      particles.add(particle);
    }
    
    // Animar partículas
    this.animateParticles(particles);
  }

  /**
   * Resalta casillas (movimientos posibles, amenazas, etc.)
   * @param {Array} squares - Lista de casillas a resaltar
   * @param {String} type - Tipo de resaltado
   */
  highlightSquares(squares, type = 'possible') {
    const colors = {
      possible: 0x00ff00,
      threat: 0xff0000,
      lastMove: 0xffff00,
      check: 0xff4444
    };
    
    const color = colors[type] || colors.possible;
    const intensity = 0.3;
    
    squares.forEach(square => {
      if (square.userData.highlight) {
        square.remove(square.userData.highlight);
      }
      
      const highlightGeometry = new THREE.PlaneGeometry(0.9, 0.9);
      const highlightMaterial = new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: intensity
      });
      
      const highlight = new THREE.Mesh(highlightGeometry, highlightMaterial);
      highlight.rotation.x = -Math.PI / 2;
      highlight.position.y = 0.051; // Ligeramente encima del tablero
      
      square.add(highlight);
      square.userData.highlight = highlight;
    });
  }

  /**
   * Cambia la vista de cámara
   * @param {String} viewName - Nombre de la vista
   * @param {THREE.Camera} camera - Cámara a animar
   * @param {THREE.OrbitControls} controls - Controles de cámara
   */
  changeView(viewName, camera, controls) {
    const views = {
      white: { position: { x: 0, y: 8, z: 6 }, target: { x: 0, y: 0, z: 0 } },
      black: { position: { x: 0, y: 8, z: -6 }, target: { x: 0, y: 0, z: 0 } },
      side: { position: { x: 10, y: 5, z: 0 }, target: { x: 0, y: 0, z: 0 } },
      top: { position: { x: 0, y: 15, z: 0.1 }, target: { x: 0, y: 0, z: 0 } },
      cinematic: { position: { x: -8, y: 12, z: 8 }, target: { x: 0, y: 0, z: 0 } }
    };
    
    const view = views[viewName];
    if (!view) return;
    
    // Animar posición de cámara
    new TWEEN.Tween(camera.position)
      .to(view.position, 1500)
      .easing(TWEEN.Easing.Cubic.InOut)
      .start();
    
    // Animar target de controles
    new TWEEN.Tween(controls.target)
      .to(view.target, 1500)
      .easing(TWEEN.Easing.Cubic.InOut)
      .onUpdate(() => controls.update())
      .start();
  }

  /**
   * Configura efectos post-procesamiento
   * @param {THREE.Scene} scene - Escena
   * @param {THREE.Camera} camera - Cámara
   * @param {THREE.WebGLRenderer} renderer - Renderizador
   * @returns {Object} Composer de efectos
   */
  setupPostProcessing(scene, camera, renderer) {
    const composer = new THREE.EffectComposer(renderer);
    
    // Pase de renderizado básico
    const renderPass = new THREE.RenderPass(scene, camera);
    composer.addPass(renderPass);
    
    // Efecto bloom
    const bloomPass = new THREE.UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.5,  // strength
      0.8,  // radius
      0.3   // threshold
    );
    composer.addPass(bloomPass);
    
    // Antialias
    const fxaaPass = new THREE.ShaderPass(THREE.FXAAShader);
    fxaaPass.material.uniforms['resolution'].value.x = 1 / window.innerWidth;
    fxaaPass.material.uniforms['resolution'].value.y = 1 / window.innerHeight;
    composer.addPass(fxaaPass);
    
    return composer;
  }

  /**
   * Crea el bucle de animación principal
   * @param {THREE.WebGLRenderer} renderer - Renderizador
   * @param {THREE.Scene} scene - Escena
   * @param {THREE.Camera} camera - Cámara
   * @param {THREE.OrbitControls} controls - Controles
   * @param {THREE.EffectComposer} composer - Composer de efectos
   * @returns {Function} Función de animación
   */
  createAnimationLoop(renderer, scene, camera, controls, composer) {
    return function animate() {
      requestAnimationFrame(animate);
      
      // Actualizar controles
      controls.update();
      
      // Actualizar tweens
      TWEEN.update();
      
      // Renderizar con efectos
      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    };
  }

  /**
   * Obtiene configuración por defecto
   * @returns {Object} Configuración por defecto
   */
  getDefaultConfig() {
    return {
      cameraPreset: 'default',
      enableShadows: true,
      enablePostProcessing: true,
      quality: 'high'
    };
  }

  /**
   * Maneja el redimensionamiento de ventana
   * @param {THREE.Camera} camera - Cámara
   * @param {THREE.WebGLRenderer} renderer - Renderizador
   * @param {THREE.EffectComposer} composer - Composer de efectos
   */
  handleResize(camera, renderer, composer) {
    const width = window.innerWidth;
    const height = window.innerHeight;
    
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    
    renderer.setSize(width, height);
    
    if (composer) {
      composer.setSize(width, height);
    }
  }
}

module.exports = Visualis3D;