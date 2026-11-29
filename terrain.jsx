import React, { useEffect, useRef } from "react";
import * as THREE from "three";

// This module is optional: no WebGL, texture, render or disposal failure may
// propagate to the rest of the museum. Keep the underlying 2D map mounted.
export default function Relief({ onFail }) {
  const host = useRef(null);
  const failCallback = useRef(onFail);
  failCallback.current = onFail;

  useEffect(() => {
    const el = host.current;
    let renderer, geometry, material, texture, observer, timeout, frame;
    let disposed = false,
      failed = false,
      draw = () => {};
    const fail = () => {
      if (disposed || failed) return;
      failed = true;
      clearTimeout(timeout);
      failCallback.current?.();
    };
    const safely =
      (fn) =>
      (...args) => {
        if (disposed || failed) return;
        try {
          fn(...args);
        } catch {
          fail();
        }
      };
    const lost = (e) => {
      e.preventDefault();
      fail();
    };
    const resize = safely(() => draw());
    const pointer = safely((e) => {
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(
        safely(() => {
          const rect = el.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          light.position.x = ((e.clientX - rect.left) / rect.width - 0.5) * 5;
          light.position.y =
            3 + ((e.clientY - rect.top) / rect.height - 0.5) * 3;
          draw();
        }),
      );
    });
    let light;
    try {
      timeout = setTimeout(fail, 15000);
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: false,
        powerPreference: "low-power",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.domElement.addEventListener("webglcontextlost", lost);
      el.appendChild(renderer.domElement);
      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-1, 1, 1.5, -1.5, 0.1, 100);
      camera.position.set(0, 0, 7.3);
      scene.add(new THREE.AmbientLight(0xffefd3, 2));
      light = new THREE.DirectionalLight(0xffebc5, 2.5);
      light.position.set(-2, 3, 5);
      scene.add(light);

      texture = new THREE.TextureLoader().load(
        "/images/americas.jpg",
        safely((t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          const canvas = document.createElement("canvas");
          canvas.width = 80;
          canvas.height = 120;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (!ctx) {
            fail();
            return;
          }
          ctx.drawImage(t.image, 0, 0, 80, 120);
          const pixels = ctx.getImageData(0, 0, 80, 120).data;
          geometry = new THREE.PlaneGeometry(2, 3, 79, 119);
          const pos = geometry.attributes.position;
          for (let i = 0; i < pos.count; i++) {
            const n = i * 4;
            const r = pixels[n],
              g = pixels[n + 1],
              b = pixels[n + 2];
            pos.setZ(i, r > b * 0.95 && r > 45 ? (r + g) * 0.00025 : -0.018);
          }
          geometry.computeVertexNormals();
          material = new THREE.MeshStandardMaterial({
            map: t,
            roughness: 1,
            metalness: 0,
            color: 0xc4b590,
          });
          scene.add(new THREE.Mesh(geometry, material));
          draw = () => {
            if (disposed || failed || !el.clientWidth || !el.clientHeight)
              return;
            const width = el.clientWidth,
              height = el.clientHeight;
            renderer.setSize(width, height, false);
            camera.left = (-1.5 * width) / height;
            camera.right = (1.5 * width) / height;
            camera.updateProjectionMatrix();
            renderer.render(scene, camera);
            if (renderer.getContext().isContextLost()) {
              fail();
              return;
            }
            clearTimeout(timeout);
          };
          draw();
          if (typeof ResizeObserver !== "undefined") {
            observer = new ResizeObserver(resize);
            observer.observe(el);
          } else window.addEventListener("resize", resize);
          el.addEventListener("pointermove", pointer);
        }),
        undefined,
        fail,
      );
    } catch {
      fail();
    }

    return () => {
      disposed = true;
      clearTimeout(timeout);
      if (frame) cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", resize);
      el.removeEventListener("pointermove", pointer);
      renderer?.domElement.removeEventListener("webglcontextlost", lost);
      // Driver disposal can also throw after context loss; isolate each resource.
      for (const resource of [geometry, material, texture, renderer]) {
        try {
          resource?.dispose();
        } catch {
          /* The 2D view must remain usable. */
        }
      }
      try {
        renderer?.forceContextLoss();
      } catch {}
      renderer?.domElement.remove();
    };
  }, []);

  return (
    <div
      className="terrain-canvas"
      ref={host}
      aria-label="Relieve 3D interpretativo del continente americano"
    />
  );
}
