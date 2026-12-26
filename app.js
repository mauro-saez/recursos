(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touchOnly = window.matchMedia && window.matchMedia('(hover: none)').matches;

  // 1) Barra de progreso de lectura + navegación activa
  var bar = document.getElementById('scroll-progress');
  var sections = ['productos', 'servicios', 'como-funciona'].map(function (id) {
    return document.getElementById(id);
  }).filter(Boolean);
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a'));

  function onScroll() {
    if (bar) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (h > 0 ? Math.min(100, (window.scrollY / h) * 100) : 0) + '%';
    }
    var active = '';
    sections.forEach(function (s) {
      if (s.getBoundingClientRect().top <= 140) active = s.id;
    });
    navLinks.forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('href') === '#' + active);
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 2) Aparición escalonada al scrollear
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal:not(.is-visible)'));
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.05, rootMargin: '0px 0px -20px 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  // 3) Tilt 3D own JS sobre tarjetas (sin librerías)
  if (!reduceMotion && !touchOnly) {
    var tilts = Array.prototype.slice.call(document.querySelectorAll('[data-tilt]'));
    tilts.forEach(function (el) {
      var raf = 0;
      el.addEventListener('pointermove', function (ev) {
        if (ev.pointerType === 'touch') return;
        var r = el.getBoundingClientRect();
        var x = (ev.clientX - r.left) / r.width;
        var y = (ev.clientY - r.top) / r.height;
        var rx = (0.5 - y) * 10;
        var ry = (x - 0.5) * 12;
        el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          el.classList.add('is-tilting');
          el.style.transform = 'perspective(1000px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-4px)';
          el.style.boxShadow = '0 30px 70px rgba(2, 6, 18, .6), 0 0 34px rgba(91, 149, 255, .18)';
        });
      });
      el.addEventListener('pointerleave', function () {
        if (raf) cancelAnimationFrame(raf);
        el.classList.remove('is-tilting');
        el.style.transform = '';
        el.style.boxShadow = '';
      });
    });
  }

  // 4) Escena 3D real en three.js (CDN vía import map)
  if (reduceMotion) return;
  var canvas = document.getElementById('hero-canvas');
  if (!canvas) return;

  var probe = document.createElement('canvas');
  var gl = probe.getContext('webgl2') || probe.getContext('webgl');
  if (!gl) {
    document.body.classList.add('no-webgl');
    return;
  }

  import('three').then(function (THREE) {
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch (err) {
      document.body.classList.add('no-webgl');
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    var scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x070d1c, 0.032);
    var camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, 13);

    scene.add(new THREE.AmbientLight(0x4f74c9, 0.75));
    var key = new THREE.PointLight(0x5b95ff, 55, 40, 2);
    key.position.set(-7, 6, 9);
    scene.add(key);
    var rim = new THREE.PointLight(0x46e2da, 40, 36, 2);
    rim.position.set(8, -4, 6);
    scene.add(rim);
    var violet = new THREE.PointLight(0x9b7bff, 35, 30, 2);
    violet.position.set(4, 7, -5);
    scene.add(violet);

    var group = new THREE.Group();
    scene.add(group);

    // Campo de partículas (1200 < 4000)
    var COUNT = 1200;
    var pos = new Float32Array(COUNT * 3);
    var col = new Float32Array(COUNT * 3);
    var palette = [new THREE.Color(0x5b95ff), new THREE.Color(0x9b7bff), new THREE.Color(0x46e2da)];
    for (var i = 0; i < COUNT; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 30;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 18;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 16 - 3;
      var c = palette[i % palette.length];
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    var pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    var pMat = new THREE.PointsMaterial({ size: 0.065, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false });
    var points = new THREE.Points(pGeo, pMat);
    group.add(points);

    // Red de nodos conectados
    var NODES = 54;
    var nodes = [];
    for (var n = 0; n < NODES; n++) {
      nodes.push(new THREE.Vector3(
        (Math.random() - 0.5) * 18 + 3,
        (Math.random() - 0.5) * 11,
        (Math.random() - 0.5) * 10 - 2
      ));
    }
    var linePts = [];
    for (var a = 0; a < NODES; a++) {
      for (var b = a + 1; b < NODES; b++) {
        if (nodes[a].distanceTo(nodes[b]) < 3.4) {
          linePts.push(nodes[a], nodes[b]);
        }
      }
    }
    var lGeo = new THREE.BufferGeometry().setFromPoints(linePts);
    var lines = new THREE.LineSegments(lGeo, new THREE.LineBasicMaterial({ color: 0x5b95ff, transparent: true, opacity: 0.22 }));
    group.add(lines);

    var dotGeo = new THREE.SphereGeometry(0.055, 8, 8);
    var dotMat = new THREE.MeshBasicMaterial({ color: 0x46e2da });
    var dots = new THREE.InstancedMesh(dotGeo, dotMat, NODES);
    var m4 = new THREE.Matrix4();
    nodes.forEach(function (v, idx) {
      m4.makeTranslation(v.x, v.y, v.z);
      dots.setMatrixAt(idx, m4);
    });
    group.add(dots);

    // Cristales low-poly flotando
    var crystals = [];
    var forms = [new THREE.IcosahedronGeometry(1, 0), new THREE.OctahedronGeometry(0.85, 0), new THREE.DodecahedronGeometry(0.75, 0)];
    var tones = [0x5b95ff, 0x9b7bff, 0x46e2da];
    for (var k = 0; k < 9; k++) {
      var mat = new THREE.MeshStandardMaterial({
        color: tones[k % 3], metalness: 0.35, roughness: 0.28,
        emissive: tones[k % 3], emissiveIntensity: 0.16, flatShading: true,
        transparent: true, opacity: 0.85
      });
      var mesh = new THREE.Mesh(forms[k % forms.length], mat);
      mesh.position.set((Math.random() - 0.5) * 17 + 2.5, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 9 - 1);
      var s = 0.35 + Math.random() * 0.85;
      mesh.scale.setScalar(s);
      mesh.userData = { rx: (Math.random() - 0.5) * 0.004, ry: (Math.random() - 0.5) * 0.005, y0: mesh.position.y, ph: Math.random() * 6.28, sp: 0.4 + Math.random() * 0.6 };
      group.add(mesh);
      crystals.push(mesh);
    }

    var mouseX = 0, mouseY = 0, curX = 0, curY = 0, scrollN = 0;
    window.addEventListener('pointermove', function (e) {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });

    var clock = new THREE.Clock();
    var running = false;
    var rafId = 0;

    function resize() {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight, false);
    }
    window.addEventListener('resize', resize, { passive: true });

    function frame() {
      if (!running) return;
      rafId = requestAnimationFrame(frame);
      var t = clock.getElapsedTime();
      scrollN = Math.min(1, window.scrollY / Math.max(1, window.innerHeight));
      curX += (mouseX - curX) * 0.045;
      curY += (mouseY - curY) * 0.045;
      group.rotation.y = curX * 0.16 + t * 0.025 + scrollN * 0.55;
      group.rotation.x = curY * 0.11 - scrollN * 0.25;
      group.position.y = -scrollN * 2.2;
      camera.position.x = curX * 0.7;
      camera.position.y = -curY * 0.45 + scrollN * 1.2;
      camera.lookAt(1.5, 0, -2);
      crystals.forEach(function (c) {
        c.rotation.x += c.userData.rx;
        c.rotation.y += c.userData.ry;
        c.position.y = c.userData.y0 + Math.sin(t * c.userData.sp + c.userData.ph) * 0.45;
      });
      renderer.render(scene, camera);
    }

    function start() {
      if (running || document.hidden) return;
      running = true;
      clock.getDelta();
      frame();
    }
    function stop() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });
    start();
  }).catch(function () {
    document.body.classList.add('no-webgl');
  });
})();
