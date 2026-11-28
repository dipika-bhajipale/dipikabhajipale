/* 3D particle sculpture for the hero (Three.js r128 + embedded point data) */
(() => {
  const host = document.getElementById('sculpture');
  const showFallback = () => {
    if (host) host.hidden = true;
    const fb = document.querySelector('.sculpture-fallback');
    if (fb) fb.hidden = false;
  };
  if (!host) return;
  if (!window.THREE || !window.PARTICLE_DATA) return showFallback();

  const data = window.PARTICLE_DATA;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(pointer: fine)').matches;
  const small = window.innerWidth < 720;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
  } catch (err) { return showFallback(); }
  renderer.setClearColor(0x000000, 0);
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);

  /* ---- build particles ---- */
  const bin = atob(data.targetPositionsBase64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const targets = new Float32Array(bytes.buffer);
  const total = data.particleCount || targets.length / 3;
  const count = small ? Math.min(total, 90000) : total;  // points are randomly ordered, so a prefix is a fair sample

  const positions = new Float32Array(count * 3);
  const scattered = new Float32Array(count * 3);
  const randoms = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    positions[i3 + 1] = -2;
    const th = Math.PI * 2 * Math.random(), ph = Math.acos(2 * Math.random() - 1), r = 3 + Math.random() * 10;
    scattered[i3] = r * Math.sin(ph) * Math.cos(th);
    scattered[i3 + 1] = r * Math.sin(ph) * Math.sin(th);
    scattered[i3 + 2] = r * Math.cos(ph);
    randoms[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aTarget', new THREE.BufferAttribute(targets.subarray(0, count * 3), 3));
  geo.setAttribute('aScattered', new THREE.BufferAttribute(scattered, 3));
  geo.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1));

  const vertex = `
    uniform float uTime; uniform float uProgress; uniform float uScroll; uniform vec3 uMouse; uniform float uMouseActive;
    uniform float uMinY; uniform float uYRange; uniform float uSize;
    uniform vec3 uColorTop; uniform vec3 uColorMid; uniform vec3 uColorBot;
    attribute vec3 aTarget; attribute vec3 aScattered; attribute float aRandom;
    varying vec3 vColor; varying float vAlpha;
    float easeOutQuart(float t){ return 1.0 - pow(1.0 - t, 4.0); }
    float smooth01(float t){ return t * t * (3.0 - 2.0 * t); }
    void main(){
      float p1 = clamp(uProgress * 2.0, 0.0, 1.0);
      float p2 = clamp((uProgress - 0.5) * 2.0, 0.0, 1.0);
      vec3 dir0 = normalize(aScattered + vec3(0.0001));
      vec3 shellPos = aTarget + dir0 * (2.5 + aRandom * 3.5);
      vec3 pos = (uProgress < 0.5) ? mix(position, shellPos, easeOutQuart(p1)) : mix(shellPos, aTarget, smooth01(p2));
      // scroll: the sculpture dissolves into drifting particles
      pos += dir0 * uScroll * (2.0 + aRandom * 9.0);
      pos.y += uScroll * (1.5 + aRandom * 3.0);
      if (uMouseActive > 0.5 && uProgress > 0.85) {
        float d = distance(pos, uMouse);
        if (d < 2.3) {
          float f = smoothstep(0.0, 1.0, (2.3 - d) / 2.3);
          pos += normalize(pos - uMouse + vec3(0.0001)) * f * (1.0 + aRandom * 1.6);
        }
      }
      pos.y += sin(uTime + aTarget.x * 3.0 + aRandom * 5.0) * 0.03 * uProgress;
      vec4 mv = modelViewMatrix * vec4(pos, 1.0);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = uSize * (12.0 * aRandom + 3.0) / -mv.z;
      float t = clamp((aTarget.y - uMinY) / uYRange, 0.0, 1.0);
      vec3 c = (t > 0.5) ? mix(uColorMid, uColorTop, (t - 0.5) * 2.0) : mix(uColorBot, uColorMid, t * 2.0);
      float tw = sin(uTime * (2.0 + aRandom * 4.0) + aRandom * 100.0) * 0.5 + 0.5;
      if (aRandom > 0.93) c = mix(c, vec3(1.0), tw * 0.9);
      vColor = c; vAlpha = (0.5 + 0.5 * aRandom) * (1.0 - uScroll * 0.55);
    }`;
  const fragment = `
    varying vec3 vColor; varying float vAlpha;
    void main(){
      float d = length(gl_PointCoord.xy - vec2(0.5));
      if (d > 0.5) discard;
      float i = pow(1.0 - d * 2.0, 1.2);
      gl_FragColor = vec4(vColor * i, vAlpha * i * 0.55);
    }`;

  const minY = Number.isFinite(data.minY) ? data.minY : -4;
  const maxY = Number.isFinite(data.maxY) ? data.maxY : 4;
  const material = new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment,
    uniforms: {
      uTime: { value: 0 }, uProgress: { value: 0 }, uScroll: { value: 0 },
      uMouse: { value: new THREE.Vector3(0, 0, 100) }, uMouseActive: { value: 0 },
      uMinY: { value: minY }, uYRange: { value: Math.max(maxY - minY, 1e-5) }, uSize: { value: 4 },
      uColorTop: { value: new THREE.Color(data.colorTop) },
      uColorMid: { value: new THREE.Color(data.colorMid) },
      uColorBot: { value: new THREE.Color(data.colorBot) }
    },
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
  });
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  points.position.y = 0.42;           // re-centre the bust vertically
  scene.add(points);

  /* ---- fit to container: bust is ~6.2 wide x 8.2 tall, never too big or small ---- */
  const HALF_H = 4.15, HALF_W = 3.55, MARGIN = 1.1;
  let pr = 1;
  function resize() {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    pr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(HALF_H / tanHalf, HALF_W / (tanHalf * camera.aspect)) * MARGIN;
    camera.position.set(0, 0, dist);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    material.uniforms.uSize.value = 0.3 * dist * (0.91 * h * pr / 935);
  }
  new ResizeObserver(resize).observe(host);
  resize();

  /* ---- pointer: sway + repel ---- */
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3();
  const ndc = new THREE.Vector2();
  let mx = 0, my = 0, pointerIn = false;
  if (fine && !reduced) {
    window.addEventListener('pointermove', (e) => {
      const r = host.getBoundingClientRect();
      mx = (e.clientX / window.innerWidth) * 2 - 1;
      my = (e.clientY / window.innerHeight) * 2 - 1;
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      pointerIn = Math.abs(ndc.x) < 1.05 && Math.abs(ndc.y) < 1.05;
    }, { passive: true });
    document.addEventListener('pointerleave', () => { pointerIn = false; });
  }

  /* ---- render loop (paused when off-screen) ---- */
  let visible = true;
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; }).observe(host);
  const clock = new THREE.Clock();
  let rotY = 0, rotX = 0;
  function frame() {
    requestAnimationFrame(frame);
    if (!visible || document.hidden) return;
    const t = clock.getElapsedTime();
    material.uniforms.uTime.value = t;
    const targetY = (reduced ? 0 : mx * 0.5 + Math.sin(t * 0.5) * 0.12);
    const targetX = (reduced ? 0 : my * 0.12 + Math.sin(t * 0.37) * 0.03);
    rotY += (targetY - rotY) * 0.05;
    rotX += (targetX - rotX) * 0.05;
    points.rotation.set(rotX, rotY, 0);
    points.updateMatrixWorld();
    const want = pointerIn && material.uniforms.uProgress.value > 0.85 ? 1 : 0;
    material.uniforms.uMouseActive.value = want;
    if (want) {
      ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectPlane(plane, hit)) material.uniforms.uMouse.value.copy(points.worldToLocal(hit.clone()));
    }
    renderer.render(scene, camera);
  }
  frame();

  /* ---- intro assembly, triggered when the boot screen finishes ---- */
  let started = false;
  function start() {
    if (started) return; started = true;
    if (window.gsap && !reduced) {
      gsap.to(material.uniforms.uProgress, { value: 1, duration: 4.2, ease: 'power2.inOut' });
    } else {
      material.uniforms.uProgress.value = 1;
    }
  }
  window.sculpture = { uniforms: material.uniforms, start };
  if (window.__portfolioReady) start(); else window.addEventListener('portfolio:ready', start, { once: true });
})();
