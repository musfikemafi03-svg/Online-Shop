import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Language, MascotSettings } from '../types';

export interface RoamingCatController {
  summonAndTalk: () => void;
  dashRandom: () => void;
}

interface RoamingCat3DProps {
  language: Language;
  settings: MascotSettings;
  visible: boolean;
  muted: boolean;
  controllerRef?: React.MutableRefObject<RoamingCatController | null>;
}

// Module-scope reusable math objects (zero GC inside animation loop)
const _headWorldPos = new THREE.Vector3();
const _bodyWorldPos = new THREE.Vector3();
const _ndcPos = new THREE.Vector3();
const _targetXY = new THREE.Vector2();
const _moveXY = new THREE.Vector2();

function playCatMeow(muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    // Classic rising-then-falling cat "Meow" pitch contour
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.28);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 450);
  } catch {
    // Ignore audio context restriction
  }
}

function createSoftShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 58);
  grad.addColorStop(0, 'rgba(24, 24, 27, 0.28)');
  grad.addColorStop(0.55, 'rgba(24, 24, 27, 0.1)');
  grad.addColorStop(1, 'rgba(24, 24, 27, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface CatRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  tailPivot: THREE.Group;
  flPivot: THREE.Group;
  frPivot: THREE.Group;
  blPivot: THREE.Group;
  brPivot: THREE.Group;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  headTopAnchor: THREE.Object3D;
  bodyCenterAnchor: THREE.Object3D;
  shadowPlane: THREE.Mesh;
  furMat: THREE.MeshStandardMaterial;
}

function buildCartoonCat(furHex: string): CatRig {
  const root = new THREE.Group();

  const furMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(furHex),
    roughness: 0.72,
    metalness: 0.03,
  });
  const creamMat = new THREE.MeshStandardMaterial({
    color: 0xfff7ed,
    roughness: 0.78,
    metalness: 0.02,
  });
  const innerEarMat = new THREE.MeshStandardMaterial({
    color: 0xfda4af,
    roughness: 0.65,
    metalness: 0.0,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.14,
    metalness: 0.12,
  });
  const whiteGlossMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.2,
    metalness: 0.05,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.5,
    metalness: 0.1,
  });
  const bellMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.22,
    metalness: 0.85,
  });

  // Soft contact shadow directly under paws
  const shadowTex = createSoftShadowTexture();
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.0),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -0.48;
  root.add(shadowPlane);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // 1. Plump Cat Body (oriented along +Z forward)
  const torsoGeo = new THREE.CapsuleGeometry(0.32, 0.44, 12, 20);
  const torso = new THREE.Mesh(torsoGeo, furMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Cream belly patch
  const bellyGeo = new THREE.SphereGeometry(0.28, 16, 14);
  const belly = new THREE.Mesh(bellyGeo, creamMat);
  belly.scale.set(0.85, 0.75, 1.25);
  belly.position.set(0, -0.1, 0.04);
  bodyGroup.add(belly);

  // Collar + Golden Bell
  const collarGeo = new THREE.TorusGeometry(0.24, 0.038, 10, 22);
  const collar = new THREE.Mesh(collarGeo, collarMat);
  collar.position.set(0, 0.15, 0.28);
  collar.rotation.x = Math.PI / 3;
  bodyGroup.add(collar);

  const bellGeo = new THREE.SphereGeometry(0.065, 14, 14);
  const bell = new THREE.Mesh(bellGeo, bellMat);
  bell.position.set(0, -0.02, 0.44);
  bodyGroup.add(bell);

  // 2. Expressive Cat Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.36, 0.38);
  bodyGroup.add(headGroup);

  const headGeo = new THREE.SphereGeometry(0.35, 24, 20);
  const head = new THREE.Mesh(headGeo, furMat);
  head.scale.set(1.08, 0.94, 0.98);
  head.castShadow = true;
  headGroup.add(head);

  // Cream muzzle puff
  const muzzleGeo = new THREE.SphereGeometry(0.14, 14, 14);
  const muzzle = new THREE.Mesh(muzzleGeo, creamMat);
  muzzle.scale.set(1.25, 0.85, 0.8);
  muzzle.position.set(0, -0.09, 0.27);
  headGroup.add(muzzle);

  // Pink nose
  const noseGeo = new THREE.ConeGeometry(0.048, 0.055, 3);
  const nose = new THREE.Mesh(noseGeo, innerEarMat);
  nose.rotation.x = Math.PI / 2;
  nose.rotation.z = Math.PI;
  nose.position.set(0, -0.04, 0.37);
  headGroup.add(nose);

  // Pointy Cat Ears + Pink Inner Ears
  const earGeo = new THREE.ConeGeometry(0.14, 0.26, 4);
  const innerEarGeo = new THREE.ConeGeometry(0.08, 0.17, 4);

  const leftEar = new THREE.Mesh(earGeo, furMat);
  leftEar.position.set(-0.21, 0.3, 0.02);
  leftEar.rotation.set(0.1, 0.2, 0.35);
  leftEar.castShadow = true;
  headGroup.add(leftEar);

  const leftInner = new THREE.Mesh(innerEarGeo, innerEarMat);
  leftInner.position.set(-0.21, 0.29, 0.06);
  leftInner.rotation.set(0.1, 0.2, 0.35);
  headGroup.add(leftInner);

  const rightEar = new THREE.Mesh(earGeo, furMat);
  rightEar.position.set(0.21, 0.3, 0.02);
  rightEar.rotation.set(0.1, -0.2, -0.35);
  rightEar.castShadow = true;
  headGroup.add(rightEar);

  const rightInner = new THREE.Mesh(innerEarGeo, innerEarMat);
  rightInner.position.set(0.21, 0.29, 0.06);
  rightInner.rotation.set(0.1, -0.2, -0.35);
  headGroup.add(rightInner);

  // Eyes + Catchlights
  const eyeGeo = new THREE.SphereGeometry(0.058, 16, 16);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.14, 0.03, 0.3);
  headGroup.add(leftEye);

  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.14, 0.03, 0.3);
  headGroup.add(rightEye);

  const glintGeo = new THREE.SphereGeometry(0.02, 10, 10);
  const lGlint = new THREE.Mesh(glintGeo, whiteGlossMat);
  lGlint.position.set(0.018, 0.02, 0.044);
  leftEye.add(lGlint);
  const rGlint = new THREE.Mesh(glintGeo, whiteGlossMat);
  rGlint.position.set(0.018, 0.02, 0.044);
  rightEye.add(rGlint);

  // Whiskers (3 per side)
  const whiskerGeo = new THREE.CylinderGeometry(0.008, 0.006, 0.28, 6);
  [-0.04, -0.08, -0.12].forEach((wy, idx) => {
    const wl = new THREE.Mesh(whiskerGeo, collarMat);
    wl.position.set(-0.27, wy, 0.26);
    wl.rotation.z = Math.PI / 2 + (idx - 1) * 0.14;
    headGroup.add(wl);

    const wr = new THREE.Mesh(whiskerGeo, collarMat);
    wr.position.set(0.27, wy, 0.26);
    wr.rotation.z = Math.PI / 2 - (idx - 1) * 0.14;
    headGroup.add(wr);
  });

  // Anchors for screen projection
  const headTopAnchor = new THREE.Object3D();
  headTopAnchor.position.set(0, 0.56, 0);
  headGroup.add(headTopAnchor);

  const bodyCenterAnchor = new THREE.Object3D();
  bodyCenterAnchor.position.set(0, 0.1, 0.1);
  bodyGroup.add(bodyCenterAnchor);

  // 3. Articulated Curved Cat Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.06, -0.36);
  bodyGroup.add(tailPivot);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.18, -0.18),
    new THREE.Vector3(0, 0.42, -0.22),
    new THREE.Vector3(0, 0.52, -0.06),
  ]);
  const tailGeo = new THREE.TubeGeometry(tailCurve, 16, 0.055, 10, false);
  const tailMesh = new THREE.Mesh(tailGeo, furMat);
  tailMesh.castShadow = true;
  tailPivot.add(tailMesh);

  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 12), creamMat);
  tailTip.position.set(0, 0.52, -0.06);
  tailPivot.add(tailTip);

  // 4. Four Articulated Paws & Legs
  const legGeo = new THREE.CapsuleGeometry(0.075, 0.2, 8, 12);
  const pawGeo = new THREE.SphereGeometry(0.088, 12, 12);

  function makeLeg(x: number, z: number) {
    const pivot = new THREE.Group();
    pivot.position.set(x, -0.14, z);
    bodyGroup.add(pivot);
    const leg = new THREE.Mesh(legGeo, furMat);
    leg.position.y = -0.13;
    leg.castShadow = true;
    pivot.add(leg);
    const paw = new THREE.Mesh(pawGeo, creamMat);
    paw.scale.set(1, 0.72, 1.2);
    paw.position.set(0, -0.28, 0.03);
    pivot.add(paw);
    return pivot;
  }

  const flPivot = makeLeg(-0.17, 0.22);
  const frPivot = makeLeg(0.17, 0.22);
  const blPivot = makeLeg(-0.17, -0.22);
  const brPivot = makeLeg(0.17, -0.22);

  return {
    root,
    bodyGroup,
    headGroup,
    tailPivot,
    flPivot,
    frPivot,
    blPivot,
    brPivot,
    leftEye,
    rightEye,
    headTopAnchor,
    bodyCenterAnchor,
    shadowPlane,
    furMat,
  };
}

export const RoamingCat3D: React.FC<RoamingCat3DProps> = ({
  language,
  settings,
  visible,
  muted,
  controllerRef,
}) => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const settingsRef = useRef(settings);
  const languageRef = useRef(language);
  const visibleRef = useRef(visible);
  const mutedRef = useRef(muted);

  const [bubbleText, setBubbleText] = useState('');
  const [speechKey, setSpeechKey] = useState(0);
  const [screenState, setScreenState] = useState({
    catX: 78,
    catY: 76,
    headX: 78,
    headY: 68,
    bubbleVisible: false,
  });

  const lineIdxRef = useRef(0);
  const hideBubbleTimerRef = useRef<number | null>(null);
  const clickHandlerRef = useRef<() => void>(() => {});
  const dashHandlerRef = useRef<() => void>(() => {});

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    visibleRef.current = visible;
  }, [visible]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    if (controllerRef) {
      controllerRef.current = {
        summonAndTalk: () => clickHandlerRef.current(),
        dashRandom: () => dashHandlerRef.current(),
      };
    }
  }, [controllerRef]);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = window.innerWidth || 1280;
    const height = window.innerHeight || 720;

    const scene = new THREE.Scene();

    const fov = 38;
    const camZ = 14;
    const camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 40);
    camera.position.set(0, 0.4, camZ);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = false;
    mount.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xfffbeb, 0xf5f5f4, 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5eb, 1.75);
    keyLight.position.set(4, 7, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xfdba74, 0.7);
    rimLight.position.set(-5, 3, -4);
    scene.add(rimLight);

    const cat = buildCartoonCat(settingsRef.current.outfitColor);
    const baseScale = window.innerWidth < 640 ? 0.82 : 0.98;
    cat.root.scale.setScalar(baseScale);
    scene.add(cat.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Compute visible world bounds at z = 0
    let halfH = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * camZ;
    let halfW = halfH * (width / height);

    // Start near bottom-right corner and roam freely across entire viewport
    let posX = halfW * 0.58;
    let posY = -halfH * 0.58;
    _targetXY.set(-halfW * 0.55, -halfH * 0.45);
    let currentYaw = -Math.PI / 2;
    let stridePhase = 0;
    let jumpOffset = 0;
    let jumpVel = 0;
    let spinBonus = 0;
    let isDashing = false;
    let dashTimer = 0;
    let restTimer = 0;
    let blinkTimer = 2.4;
    let scrollBoostTimer = 0;

    const pickRandomScreenTarget = (dash = false) => {
      const marginX = Math.max(1.2, halfW * 0.16);
      const marginTop = Math.max(1.4, halfH * 0.24);
      const marginBottom = Math.max(1.1, halfH * 0.16);
      const rx = THREE.MathUtils.randFloat(-halfW + marginX, halfW - marginX);
      const ry = THREE.MathUtils.randFloat(-halfH + marginBottom, halfH - marginTop);
      _targetXY.set(rx, ry);
      isDashing = dash || Math.random() > 0.45;
      dashTimer = isDashing ? 2.4 : 3.6;
      restTimer = 0;
    };

    const showSpeechBubble = () => {
      const s = settingsRef.current;
      const lines = languageRef.current === 'bn' ? s.speechLinesBn : s.speechLinesEn;
      const safe = lines.length > 0 ? lines : ['Meow!'];
      const text = safe[lineIdxRef.current % safe.length];
      lineIdxRef.current += 1;

      setBubbleText(text);
      setSpeechKey((k) => k + 1);
      setScreenState((prev) => ({ ...prev, bubbleVisible: true }));

      if (hideBubbleTimerRef.current) {
        window.clearTimeout(hideBubbleTimerRef.current);
      }
      hideBubbleTimerRef.current = window.setTimeout(() => {
        setScreenState((prev) => ({ ...prev, bubbleVisible: false }));
      }, 4200);
    };

    clickHandlerRef.current = () => {
      playCatMeow(mutedRef.current);
      jumpVel = 5.4;
      spinBonus = Math.PI * 2;
      showSpeechBubble();
      // Immediately dart to a different random place on the website!
      pickRandomScreenTarget(true);
    };

    dashHandlerRef.current = () => {
      jumpVel = 3.8;
      pickRandomScreenTarget(true);
    };

    // React when user scrolls: cat perks up & trots/follows playfully across viewport!
    let lastScrollY = window.scrollY;
    const onScroll = () => {
      const dy = Math.abs(window.scrollY - lastScrollY);
      lastScrollY = window.scrollY;
      if (dy > 18) {
        scrollBoostTimer = 1.4;
        if (restTimer > 0) {
          pickRandomScreenTarget(true);
        }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const onResize = () => {
      const w = window.innerWidth || 1280;
      const h = window.innerHeight || 720;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      halfH = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * camZ;
      halfW = halfH * (w / h);
      cat.root.scale.setScalar(w < 640 ? 0.82 : 0.98);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let syncCounter = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;

      cat.root.visible = visibleRef.current;
      if (!visibleRef.current) {
        renderer.render(scene, camera);
        if (isSoftwareGl) afterDraw(tick);
        else frameId = requestAnimationFrame(tick);
        return;
      }

      const s = settingsRef.current;
      cat.furMat.color.set(s.outfitColor);
      const speedMult = THREE.MathUtils.clamp(s.speedMultiplier, 0.5, 2.0);

      // Jump physics
      if (jumpOffset > 0 || jumpVel !== 0) {
        jumpOffset += jumpVel * dt;
        jumpVel -= 16.5 * dt;
        if (jumpOffset <= 0) {
          jumpOffset = 0;
          jumpVel = 0;
        }
      }

      if (spinBonus > 0.02) {
        spinBonus = THREE.MathUtils.damp(spinBonus, 0, 7, dt);
      } else {
        spinBonus = 0;
      }

      if (scrollBoostTimer > 0) scrollBoostTimer -= dt;

      // Blinking
      blinkTimer -= dt;
      if (blinkTimer <= 0) blinkTimer = 2.4 + Math.random() * 2.5;
      const isBlink = blinkTimer < 0.13;
      cat.leftEye.scale.y = isBlink ? 0.12 : 1;
      cat.rightEye.scale.y = isBlink ? 0.12 : 1;

      _moveXY.set(_targetXY.x - posX, _targetXY.y - posY);
      const dist = _moveXY.length();

      if (!s.autoRoam && dist < 0.15 && scrollBoostTimer <= 0) {
        // Gentle idle purr pose facing slightly forward
        const diff = Math.atan2(Math.sin(0.25 - currentYaw), Math.cos(0.25 - currentYaw));
        currentYaw += diff * (1 - Math.exp(-6 * dt));
        cat.flPivot.rotation.x = THREE.MathUtils.damp(cat.flPivot.rotation.x, 0, 10, dt);
        cat.frPivot.rotation.x = THREE.MathUtils.damp(cat.frPivot.rotation.x, 0, 10, dt);
        cat.blPivot.rotation.x = THREE.MathUtils.damp(cat.blPivot.rotation.x, 0, 10, dt);
        cat.brPivot.rotation.x = THREE.MathUtils.damp(cat.brPivot.rotation.x, 0, 10, dt);
        cat.tailPivot.rotation.z = Math.sin(now * 0.005) * 0.35;
        cat.bodyGroup.position.y = Math.sin(now * 0.004) * 0.03 + jumpOffset;
      } else if (restTimer > 0) {
        restTimer -= dt;
        const diff = Math.atan2(Math.sin(0.2 - currentYaw), Math.cos(0.2 - currentYaw));
        currentYaw += diff * (1 - Math.exp(-6 * dt));
        cat.flPivot.rotation.x = THREE.MathUtils.damp(cat.flPivot.rotation.x, 0, 10, dt);
        cat.frPivot.rotation.x = THREE.MathUtils.damp(cat.frPivot.rotation.x, 0, 10, dt);
        cat.blPivot.rotation.x = THREE.MathUtils.damp(cat.blPivot.rotation.x, 0, 10, dt);
        cat.brPivot.rotation.x = THREE.MathUtils.damp(cat.brPivot.rotation.x, 0, 10, dt);
        cat.tailPivot.rotation.z = Math.sin(now * 0.007) * 0.45;
        cat.bodyGroup.position.y = Math.sin(now * 0.005) * 0.025 + jumpOffset;
        if (restTimer <= 0) pickRandomScreenTarget(false);
      } else {
        dashTimer -= dt;
        if (dist < 0.2) {
          if (s.autoRoam) {
            restTimer = 0.7 + Math.random() * 1.1;
          }
        } else if (dashTimer <= 0 && s.autoRoam) {
          pickRandomScreenTarget(false);
        } else {
          const boost = scrollBoostTimer > 0 ? 1.45 : 1;
          const speed = (isDashing ? 4.4 : 2.15) * speedMult * boost;
          const stepFreq = (isDashing ? 16 : 9.5) * speedMult * boost;

          _moveXY.normalize();
          posX += _moveXY.x * speed * dt;
          posY += _moveXY.y * speed * dt;

          // Keep cat facing horizontally toward travel direction
          const desiredYaw = Math.atan2(_moveXY.x, 0.45);
          const diff = Math.atan2(Math.sin(desiredYaw - currentYaw), Math.cos(desiredYaw - currentYaw));
          currentYaw += diff * (1 - Math.exp(-9 * dt));

          stridePhase += dt * stepFreq;
          const amp = isDashing ? 0.78 : 0.48;
          const s1 = Math.sin(stridePhase) * amp;
          const s2 = Math.sin(stridePhase + Math.PI * 0.85) * amp;

          cat.flPivot.rotation.x = s1;
          cat.brPivot.rotation.x = s1;
          cat.frPivot.rotation.x = -s2;
          cat.blPivot.rotation.x = -s2;
          cat.tailPivot.rotation.z = Math.sin(stridePhase * 0.6) * 0.42;
          cat.bodyGroup.position.y =
            Math.abs(Math.cos(stridePhase)) * (isDashing ? 0.13 : 0.06) + jumpOffset;
          cat.headGroup.rotation.z = Math.sin(stridePhase * 0.5) * 0.06;
        }
      }

      cat.root.position.set(posX, posY, 0);
      cat.root.rotation.y = currentYaw + spinBonus;

      const shadowScale = Math.max(0.5, 1 - jumpOffset * 0.3);
      cat.shadowPlane.scale.set(shadowScale, shadowScale, 1);

      // Project cat center & ear-top anchor to screen percentages
      syncCounter += 1;
      if (syncCounter % 2 === 0) {
        cat.bodyCenterAnchor.getWorldPosition(_bodyWorldPos);
        _ndcPos.copy(_bodyWorldPos).project(camera);
        const cx = THREE.MathUtils.clamp(((_ndcPos.x + 1) / 2) * 100, 5, 95);
        const cy = THREE.MathUtils.clamp(((-_ndcPos.y + 1) / 2) * 100, 8, 92);

        cat.headTopAnchor.getWorldPosition(_headWorldPos);
        _ndcPos.copy(_headWorldPos).project(camera);
        const hx = THREE.MathUtils.clamp(((_ndcPos.x + 1) / 2) * 100, 14, 86);
        const hy = THREE.MathUtils.clamp(((-_ndcPos.y + 1) / 2) * 100, 10, 82);

        setScreenState((prev) => {
          if (
            Math.abs(prev.catX - cx) > 0.25 ||
            Math.abs(prev.catY - cy) > 0.25 ||
            Math.abs(prev.headX - hx) > 0.25 ||
            Math.abs(prev.headY - hy) > 0.25
          ) {
            return { ...prev, catX: cx, catY: cy, headX: hx, headY: hy };
          }
          return prev;
        });
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      if (hideBubbleTimerRef.current) clearTimeout(hideBubbleTimerRef.current);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (!visible) return null;

  const catName = language === 'bn' ? settings.nameBn : settings.nameEn;

  return (
    <div className="fixed inset-0 z-40 pointer-events-none overflow-hidden" aria-live="polite">
      {/* Transparent 3D WebGL Layer */}
      <div ref={canvasMountRef} className="w-full h-full pointer-events-none" />

      {/* Interactive Click Target Tracking the 3D Cat */}
      <button
        type="button"
        onClick={() => clickHandlerRef.current()}
        style={{
          left: `${screenState.catX}%`,
          top: `${screenState.catY}%`,
          transform: 'translate(-50%, -50%)',
        }}
        title={
          language === 'bn'
            ? `${catName}-কে ক্লিক করুন!`
            : `Click ${catName} to hear & move!`
        }
        aria-label={
          language === 'bn'
            ? `${catName} থ্রিডি বিড়াল — কথা বলতে ও সরাতে ক্লিক করুন`
            : `${catName} 3D cat — click to talk and roam`
        }
        className="pointer-events-auto absolute w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-transparent cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
      />

      {/* Speech Bubble floating above the 3D Cat's ears */}
      {screenState.bubbleVisible && bubbleText && (
        <div
          key={speechKey}
          style={{
            left: `${screenState.headX}%`,
            top: `${screenState.headY}%`,
          }}
          className="animate-bubble-pop absolute pointer-events-none max-w-[230px] sm:max-w-[280px]"
        >
          <div className="relative bg-white text-zinc-900 border-2 border-orange-500 rounded-xl px-3.5 py-2.5 shadow-lg text-xs sm:text-sm font-semibold leading-snug">
            <span className="text-orange-600 mr-1">{catName}:</span>
            {bubbleText}
            <div className="absolute left-1/2 -bottom-2 -translate-x-1/2 w-3 h-3 bg-white border-r-2 border-b-2 border-orange-500 rotate-45" />
          </div>
        </div>
      )}
    </div>
  );
};
