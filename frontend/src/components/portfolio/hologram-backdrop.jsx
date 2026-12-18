"use client";

import { useEffect, useRef } from "react";
import styles from "./hologram.module.css";

const waveCount = 8;
const waveLifetime = 1.3;
const maxBufferPixels = 180_000;
const frameInterval = 1000 / 30 - 2;

const vertexSource = `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const fragmentSource = `
precision highp float;

uniform vec2 resolution;
uniform vec2 bufferSize;
uniform vec3 waves[${waveCount}];
uniform float scrollOffset;
uniform float time;

float hash(vec2 cell) {
  vec3 p = fract(vec3(cell.xyx) * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, bufferSize.y - gl_FragCoord.y)
    * resolution / bufferSize;
  float scale = max(resolution.x, 470.0);
  vec2 surface = pixel + vec2(0.0, scrollOffset);
  vec2 p = surface / scale;
  float drift = time * 0.31;
  float dye = 0.0;
  float rim = 0.0;
  for (int i = 0; i < ${waveCount}; i++) {
    float progress = waves[i].z;
    if (progress < 1.0) {
      vec2 delta = (surface - waves[i].xy) / scale;
      delta.y += delta.x * 0.44 + sin(delta.x * 32.0 + progress * 3.4) * 0.018;
      delta.x *= 0.61;
      float distance = length(delta);
      float radius = 0.018 + 0.123 * progress;
      float fade = smoothstep(0.0, 0.06, progress) * (1.0 - smoothstep(0.26, 1.0, progress));
      float body = (1.0 - smoothstep(radius * 0.34, radius, distance)) * fade;
      float edge = (1.0 - smoothstep(0.008, 0.035, abs(distance - radius))) * fade;
      dye = max(dye, body);
      rim = max(rim, edge * smoothstep(-0.04, 0.06, delta.y));
      p += vec2(delta.y * 0.8, -delta.x * 1.4) * body;
    }
  }

  p.x += 0.20 * sin(p.y * 4.2 - drift * 1.10);
  p.y += 0.18 * sin(p.x * 4.8 + drift * 0.83);
  float phase = p.y * 7.0 + p.x * 2.8
    + 1.95 * sin(p.x * 4.1 + p.y * 2.7 - drift * 0.90)
    + 0.67 * cos(p.y * 7.0 - p.x * 3.8 + drift * 0.6)
    - drift * 1.24;
  float fold = sin(phase) - dye * 1.26 + rim * 0.89;
  float ribbon = smoothstep(-0.32, 0.76, fold);
  float sheen = smoothstep(0.22, 0.95, fold);
  vec3 ink = vec3(0.055, 0.016, 0.041);
  vec3 rose = vec3(0.43, 0.19, 0.35);
  vec3 light = vec3(0.91, 0.55, 0.73);
  vec3 color = mix(mix(ink, rose, ribbon), light, sheen);

  vec2 weave = vec2(surface.x + surface.y * 0.16, surface.y - surface.x * 0.13);
  float threads = sin(weave.x * 2.1) * 0.6 + sin(weave.y * 2.5) * 0.4;
  float grain = mix(hash(floor(surface)), hash(floor(surface / 1.7)), 0.34);
  color += (grain - 0.55 + threads * 0.26) * (0.10 + sheen * 0.22 + rim * 0.07);

  float edge = smoothstep(0.24, 0.49, abs(pixel.x / resolution.x - 0.5));
  gl_FragColor = vec4(color * (0.72 + edge * 0.25), 1.0);
}`;

function createProgram(gl) {
  const program = gl.createProgram();

  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertexSource],
    [gl.FRAGMENT_SHADER, fragmentSource],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      gl.deleteProgram(program);
      return null;
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }

  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
  return null;
}

export default function HologramBackdrop() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = canvas.closest("section");
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      powerPreference: "low-power",
    });
    if (!gl) return;

    const program = createProgram(gl);
    if (!program) return;
    // biome-ignore lint/correctness/useHookAtTopLevel: This is a WebGL API.
    gl.useProgram(program);

    const triangle = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const uniforms = Object.fromEntries(
      ["resolution", "bufferSize", "waves[0]", "scrollOffset", "time"].map(
        (name) => [name, gl.getUniformLocation(program, name)],
      ),
    );
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const forcedColors = matchMedia("(forced-colors: active)");
    let frame = 0;
    let visible = false;
    let lost = false;
    let lastFrame;
    let elapsed = 0;
    let geometryDirty = true;
    const waves = Array(waveCount).fill(null);
    const waveUniforms = new Float32Array(waveCount * 3);
    let nextWave = 0;
    let lastWave;

    function schedule() {
      if (
        !frame &&
        visible &&
        !document.hidden &&
        !forcedColors.matches &&
        !lost
      ) {
        frame = requestAnimationFrame(draw);
      }
    }

    function invalidateGeometry() {
      geometryDirty = true;
      schedule();
    }

    function draw(now) {
      frame = 0;
      if (!visible || document.hidden || forcedColors.matches || lost) return;

      const moving = !reduced.matches;
      const duration = now - (lastFrame ?? now - 1000 / 30);
      if (moving && duration < frameInterval) {
        schedule();
        return;
      }

      if (geometryDirty) {
        const bounds = canvas.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;
        const ratio = Math.min(
          1,
          Math.sqrt(maxBufferPixels / (bounds.width * bounds.height)),
        );
        const width = Math.max(1, Math.floor(bounds.width * ratio));
        const height = Math.max(1, Math.floor(bounds.height * ratio));
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
          gl.viewport(0, 0, width, height);
        }
        gl.uniform2f(uniforms.resolution, bounds.width, bounds.height);
        gl.uniform2f(uniforms.bufferSize, width, height);
        gl.uniform1f(
          uniforms.scrollOffset,
          bounds.top - section.getBoundingClientRect().top,
        );
        geometryDirty = false;
      }

      lastFrame = now;
      if (moving) elapsed += Math.min(80, duration) / 1000;

      waves.forEach((wave, index) => {
        const offset = index * 3;
        waveUniforms[offset] = wave?.x ?? 0;
        waveUniforms[offset + 1] = wave?.y ?? 0;
        waveUniforms[offset + 2] =
          moving && wave ? (elapsed - wave.started) / waveLifetime : 1;
      });

      gl.uniform3fv(uniforms["waves[0]"], waveUniforms);
      gl.uniform1f(uniforms.time, moving ? elapsed : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!canvas.hasAttribute("data-ready")) canvas.dataset.ready = "";
      if (moving) schedule();
    }

    function move(event) {
      if (event.pointerType !== "mouse" || reduced.matches) return;

      const { left, top } = section.getBoundingClientRect();
      const x = event.clientX - left;
      const y = event.clientY - top;
      if (
        lastWave &&
        (event.timeStamp - lastWave.time < 76 ||
          Math.hypot(x - lastWave.x, y - lastWave.y) < 26)
      )
        return;

      lastWave = { x, y, time: event.timeStamp, started: elapsed };
      waves[nextWave] = lastWave;
      nextWave = (nextWave + 1) % waveCount;
    }

    function leave() {
      lastWave = undefined;
    }

    function changeMotionPreference() {
      waves.fill(null);
      leave();
      lastFrame = undefined;
      schedule();
    }

    function loseContext() {
      lost = true;
      delete canvas.dataset.ready;
    }

    function updateVisibility() {
      cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = undefined;
      invalidateGeometry();
    }

    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updateVisibility();
    });
    visibility.observe(section);
    const resize = new ResizeObserver(invalidateGeometry);
    resize.observe(canvas);
    window.addEventListener("scroll", invalidateGeometry, { passive: true });
    document.addEventListener("visibilitychange", updateVisibility);
    section.addEventListener("pointermove", move, { passive: true });
    section.addEventListener("pointerleave", leave);
    section.addEventListener("pointercancel", leave);
    canvas.addEventListener("webglcontextlost", loseContext);
    reduced.addEventListener("change", changeMotionPreference);
    forcedColors.addEventListener("change", updateVisibility);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      visibility.disconnect();
      window.removeEventListener("scroll", invalidateGeometry);
      document.removeEventListener("visibilitychange", updateVisibility);
      section.removeEventListener("pointermove", move);
      section.removeEventListener("pointerleave", leave);
      section.removeEventListener("pointercancel", leave);
      canvas.removeEventListener("webglcontextlost", loseContext);
      reduced.removeEventListener("change", changeMotionPreference);
      forcedColors.removeEventListener("change", updateVisibility);
      delete canvas.dataset.ready;
      gl.deleteBuffer(triangle);
      gl.deleteProgram(program);
    };
  }, []);

  return (
    <div className={styles.backdrop} aria-hidden="true">
      <canvas ref={canvasRef} className={styles.field} inert />
    </div>
  );
}
