import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

function createGlowTexture(colorHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, colorHex);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export default function TacticalCanvas() {
  const mountRef = useRef(null);

  useEffect(() => {
    const isMobile = window.innerWidth < 900 || window.matchMedia('(pointer: coarse)').matches;
    if (isMobile) return;

    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.z = 14;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Soft Unreal-Engine-style 3D glowing embers (Red & Electric Blue, no cheap wireframes)
    const redTex = createGlowTexture('rgba(255, 30, 45, 0.95)');
    const blueTex = createGlowTexture('rgba(203, 213, 225, 0.75)');

    const count = 110;
    const redGeo = new THREE.BufferGeometry();
    const blueGeo = new THREE.BufferGeometry();
    const redPos = new Float32Array(count * 3);
    const bluePos = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      redPos[i * 3] = (Math.random() - 0.5) * 32;
      redPos[i * 3 + 1] = (Math.random() - 0.5) * 22;
      redPos[i * 3 + 2] = (Math.random() - 0.5) * 18;

      bluePos[i * 3] = (Math.random() - 0.5) * 32;
      bluePos[i * 3 + 1] = (Math.random() - 0.5) * 22;
      bluePos[i * 3 + 2] = (Math.random() - 0.5) * 18;
    }

    redGeo.setAttribute('position', new THREE.BufferAttribute(redPos, 3));
    blueGeo.setAttribute('position', new THREE.BufferAttribute(bluePos, 3));

    const redMat = new THREE.PointsMaterial({
      map: redTex,
      size: 0.45,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.75,
    });
    const blueMat = new THREE.PointsMaterial({
      map: blueTex,
      size: 0.45,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.7,
    });

    const redEmbers = new THREE.Points(redGeo, redMat);
    const blueEmbers = new THREE.Points(blueGeo, blueMat);
    scene.add(redEmbers);
    scene.add(blueEmbers);

    const mouse = { x: 0, y: 0 };
    let targetScroll = 0;
    let currentScroll = 0;

    const onMouseMove = (e) => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    const onScroll = () => {
      targetScroll = window.scrollY;
    };
    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);

    let animId;
    function animate() {
      animId = requestAnimationFrame(animate);
      currentScroll += (targetScroll - currentScroll) * 0.08;

      const rPos = redGeo.attributes.position;
      const bPos = blueGeo.attributes.position;
      for (let i = 0; i < count; i++) {
        let ry = rPos.getY(i) + 0.025;
        if (ry > 11) ry = -11;
        rPos.setY(i, ry);

        let by = bPos.getY(i) + 0.02;
        if (by > 11) by = -11;
        bPos.setY(i, by);
      }
      rPos.needsUpdate = true;
      bPos.needsUpdate = true;

      redEmbers.rotation.y = currentScroll * 0.0012;
      blueEmbers.rotation.y = -currentScroll * 0.001;

      camera.position.x += (mouse.x * 1.2 - camera.position.x) * 0.03;
      camera.position.y += (mouse.y * 0.8 - currentScroll * 0.002 - camera.position.y) * 0.03;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    }

    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      redTex.dispose();
      blueTex.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1,
        pointerEvents: 'none',
      }}
    />
  );
}
