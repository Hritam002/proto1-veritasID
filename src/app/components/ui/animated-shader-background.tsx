import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

const AnoAI = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const material = new THREE.ShaderMaterial({
      uniforms: {
        iTime: { value: 0 },
        iResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) }
      },
      vertexShader: `
        void main() {
          gl_Position = vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float iTime;
        uniform vec2 iResolution;

        #define NUM_OCTAVES 4

        float rand(vec2 n) {
          return fract(sin(dot(n, vec2(12.9898, 4.1414))) * 43758.5453);
        }

        float noise(vec2 p) {
          vec2 ip = floor(p);
          vec2 u = fract(p);
          u = u*u*(3.0-2.0*u);
          float res = mix(
            mix(rand(ip), rand(ip + vec2(1.0, 0.0)), u.x),
            mix(rand(ip + vec2(0.0, 1.0)), rand(ip + vec2(1.0, 1.0)), u.x), u.y);
          return res * res;
        }

        float fbm(vec2 x) {
          float v = 0.0;
          float a = 0.5;
          vec2 shift = vec2(100);
          mat2 rot = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.5));
          for (int i = 0; i < NUM_OCTAVES; ++i) {
            v += a * noise(x);
            x = rot * x * 2.0 + shift;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec2 uv = gl_FragCoord.xy / iResolution.xy;
          vec2 centeredP = (gl_FragCoord.xy - iResolution.xy * 0.5) / iResolution.y;
          
          // Background layer - Stars
          float starSeed = rand(floor(gl_FragCoord.xy * 0.15));
          float starBrightness = 0.0;
          if (starSeed > 0.998) {
            float twinkle = sin(iTime * (2.0 + starSeed * 10.0) + starSeed * 100.0) * 0.5 + 0.5;
            starBrightness = pow(twinkle, 3.0) * 0.8;
          }

          // Aurora Filament Layer
          vec2 shake = vec2(sin(iTime * 1.2) * 0.005, cos(iTime * 2.1) * 0.005);
          // Scale p down slightly so filaments are larger and fill more screen
          vec2 p = (centeredP + shake) * mat2(4.0, -3.0, 3.0, 4.0);
          
          vec4 o = vec4(0.0);
          float f = 1.5 + fbm(p + vec2(iTime * 2.0, 0.0)) * 0.8;

          for (float i = 0.0; i < 35.0; i++) {
            vec2 v = p + cos(i * i + (iTime + p.x * 0.05) * 0.02 + i * vec2(11.0, 9.0)) * 3.0 
                   + vec2(sin(iTime * 1.5 + i) * 0.005, cos(iTime * 1.8 - i) * 0.005);
            
            float tailNoise = fbm(v + vec2(iTime * 0.3, i)) * 0.4 * (1.0 - (i / 35.0));
            
            vec4 auroraColors = vec4(
              0.1 + 0.4 * sin(i * 0.15 + iTime * 0.3),
              0.2 + 0.6 * cos(i * 0.2 + iTime * 0.4),
              0.6 + 0.4 * sin(i * 0.3 + iTime * 0.25),
              1.0
            );

            // denominator adjustment to spread filaments more towards center
            float dist = length(max(abs(v), vec2(0.35, 0.35))); 
            vec4 currentContribution = auroraColors * exp(sin(i * i + iTime * 0.7)) / (dist * 12.0);
            
            float visibilityFactor = smoothstep(0.0, 1.0, i / 35.0);
            o += currentContribution * (1.2 + tailNoise) * visibilityFactor;
          }

          // Tone mapping and gamma adjustment
          o = tanh(pow(o / 15.0, vec4(1.1)));
          vec3 finalCol = o.rgb * 2.0 + vec3(starBrightness);

          gl_FragColor = vec4(finalCol, 1.0);
        }
      `
    });

    const geometry = new THREE.PlaneGeometry(2, 2);
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let frameId: number;
    const animate = () => {
      material.uniforms.iTime.value += 0.012;
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };
    animate();

    const handleResize = () => {
      renderer.setSize(window.innerWidth, window.innerHeight);
      material.uniforms.iResolution.value.set(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden"
      aria-hidden="true"
    />
  );
};

export { AnoAI as AnimatedShaderBackground };
export default AnoAI;
