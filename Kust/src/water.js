import * as THREE from 'three';

// Один шейдер для океана и рек: медленные волны, блики, бирюзовая отмель и пена у берега.
export function createWaterMaterial({ river = false, islandRadius = 700 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uCameraPosition: { value: new THREE.Vector3(0, 30, 0) },
      uSunDirection: { value: new THREE.Vector3(0.48, 0.81, 0.34).normalize() },
      uIslandRadius: { value: islandRadius },
      uIsRiver: { value: river ? 1 : 0 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPosition;
      float waveHeight(vec2 p) {
        return 0.045 * sin(dot(p, vec2(0.78, 0.62)) * 0.09 + uTime * 0.8)
          + 0.026 * sin(dot(p, vec2(-0.47, 0.88)) * 0.18 - uTime * 0.95)
          + 0.014 * sin(p.x * 0.30 + p.y * 0.14 + uTime * 1.4);
      }
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        worldPosition.y += waveHeight(worldPosition.xz);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uIslandRadius;
      uniform float uIsRiver;
      uniform vec3 uCameraPosition;
      uniform vec3 uSunDirection;
      varying vec3 vWorldPosition;
      void main() {
        vec2 p = vWorldPosition.xz;
        vec2 k1 = vec2(0.78, 0.62) * 0.09;
        vec2 k2 = vec2(-0.47, 0.88) * 0.18;
        vec2 k3 = vec2(0.30, 0.14);
        float a = dot(p, k1) + uTime * 0.8;
        float b = dot(p, k2) - uTime * 0.95;
        float c = dot(p, k3) + uTime * 1.4;
        vec2 gradient = 0.045 * cos(a) * k1 + 0.026 * cos(b) * k2 + 0.014 * cos(c) * k3;
        vec3 normal = normalize(vec3(-gradient.x * 8.0, 1.0, -gradient.y * 8.0));
        vec3 viewDir = normalize(uCameraPosition - vWorldPosition);
        vec3 sunDir = normalize(uSunDirection);
        vec3 halfDir = normalize(viewDir + sunDir);

        float ripple = 0.5 + 0.5 * sin(p.x * 0.19 + p.y * 0.13 + uTime * 1.2)
          * cos(p.x * 0.11 - p.y * 0.21 - uTime * 0.82);
        float crossWave = sin(p.x * 0.21 + p.y * 0.12 + uTime * 1.45)
          * sin(p.x * -0.13 + p.y * 0.27 - uTime * 1.1);
        float waveCrest = smoothstep(0.35, 0.88, crossWave);
        float riverFlow = sin(p.x * 0.42 + p.y * 0.28 + uTime * 1.9
          + sin(p.x * 0.13 - p.y * 0.17 - uTime * 0.7) * 0.85)
          * sin(p.x * -0.24 + p.y * 0.48 - uTime * 1.6);
        float riverCrest = smoothstep(0.34, 0.94, riverFlow);
        vec3 deepWater = vec3(0.012, 0.125, 0.205);
        vec3 clearWater = vec3(0.025, 0.31, 0.37);
        vec3 riverWater = vec3(0.026, 0.32, 0.34);
        vec3 color = mix(deepWater, clearWater, 0.12 + ripple * 0.76);
        color = mix(color, riverWater * (0.82 + ripple * 0.34), uIsRiver);
        color = mix(color, vec3(0.12, 0.48, 0.52), waveCrest * (0.33 - uIsRiver * 0.12));
        color += vec3(0.035, 0.075, 0.078) * pow(max(crossWave, 0.0), 6.0) * (1.0 - uIsRiver * 0.35);
        color = mix(color, vec3(0.13, 0.49, 0.52), riverCrest * uIsRiver * 0.52);
        color += vec3(0.025, 0.075, 0.08) * pow(max(riverFlow, 0.0), 5.0) * uIsRiver;

        // Приближённая неровная береговая линия совпадает с формой острова.
        float islandDistance = pow(pow(abs(p.x), 3.35) + pow(abs(p.y), 3.35), 1.0 / 3.35);
        float coastNoise = 11.5 * sin(p.x * 0.0034 + 13.1) * cos(p.y * 0.0034 - 7.3)
          + 6.0 * sin(p.x * 0.0021 - p.y * 0.0047);
        float coastDelta = islandDistance + coastNoise - uIslandRadius * 0.946;
        // Океан закрывает только пространство вне суши: иначе его сплошная плоскость
        // перекрывает реки, прорезанные ниже уровня моря.
        if (uIsRiver < 0.5 && coastDelta < 0.0) discard;
        float shallows = 1.0 - smoothstep(2.0, 78.0, abs(coastDelta));
        color = mix(color, vec3(0.075, 0.39, 0.43), shallows * (0.48 - uIsRiver * 0.15));
        float foamDrift = sin(p.x * 0.09 + p.y * 0.07 + uTime * 1.7) * 7.0;
        float foam = (1.0 - smoothstep(1.0, 9.0, abs(coastDelta + foamDrift))) * shallows * (1.0 - uIsRiver * 0.82);
        color = mix(color, vec3(0.72, 0.86, 0.80), foam * 0.75);

        float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.2);
        color = mix(color, vec3(0.23, 0.51, 0.57), fresnel * 0.22);
        float specular = pow(max(dot(normal, halfDir), 0.0), 48.0);
        color += vec3(1.0, 0.91, 0.72) * specular * (0.78 - uIsRiver * 0.28);
        color *= 0.88 + max(dot(normal, sunDir), 0.0) * 0.15;
        float distanceToCamera = length(uCameraPosition.xz - p);
        float haze = smoothstep(420.0, 1350.0, distanceToCamera);
        color = mix(color, vec3(0.30, 0.52, 0.61), haze * 0.30);

        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: THREE.DoubleSide,
    transparent: false,
    depthWrite: true,
    depthTest: true,
  });
}
