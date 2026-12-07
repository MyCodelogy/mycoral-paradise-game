import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const BALLOON_PAD = { x: 20, z: -2, y: 3.2, radius: 5.2 };
export const RAIN_DRUM_POS = { x: -16.5, z: -6.0 };
export const WATER_LEVEL = 0.0;

// Karst monoliths & coastal bluffs framing the cove & horizon: [x, z, rx, ry, rz]
export const KARST_FORMATIONS: Array<[number, number, number, number, number]> = [
  [-26, 42, 7.5, 19, 6.5],
  [27, 45, 8.2, 22, 7.2],
  [-42, 16, 8.5, 21, 10],
  [42, 18, 9.0, 23, 11],
  [-44, -14, 10.5, 25, 12],
  [44, -12, 10.5, 24, 12],
  [-24, -45, 12, 26, 9],
  [0, -48, 14, 28, 10],
  [26, -44, 12, 25, 9],
];

export function getShorelineZ(x: number): number {
  return 6.0 + 0.0075 * x * x;
}

export function getTerrainHeight(x: number, z: number): number {
  const shoreZ = getShorelineZ(x);
  const distFromShore = z - shoreZ; // + is toward sea, - is inland

  let h = 0;
  if (distFromShore >= 0) {
    // Underwater lagoon seabed sloping smoothly to ~ -4.1m
    const t = Math.min(1, distFromShore / 26);
    h = -4.1 * Math.sin(t * Math.PI * 0.5);
  } else {
    // Beach rising smoothly into lush jungle (matched slope at shoreline)
    const inland = -distFromShore;
    const beach = 2.6 * (1.0 - Math.exp(-inland / 10.6));
    const jungleRamp = THREE.MathUtils.smoothstep(inland, 12, 42);
    const jungleLift = 1.8 * jungleRamp * (0.35 + 0.65 * Math.min(1.4, Math.max(0, (inland - 12) / 28)));
    h = beach + jungleLift;
  }

  // Smoothly blend seabed and land micro-undulation across the shoreline
  const seaNoise = Math.sin(x * 0.11 + z * 0.08) * 0.24;
  const landNoise = Math.sin(x * 0.09) * Math.cos(z * 0.09) * 0.40;
  const seaBlend = THREE.MathUtils.smoothstep(distFromShore, -4.5, 4.5);
  h += THREE.MathUtils.lerp(landNoise, seaNoise, seaBlend);

  // Flanking coastal headlands & back cove rim shaped into low, rounded karst hills
  // (smoothly cresting and rounding down toward the outer mesh border so corners never form sharp peaks)
  let sideNorm = 0;
  const sideDist = Math.abs(x) - 32;
  if (sideDist > 0) {
    const zFade = 1.0 - THREE.MathUtils.smoothstep(z, 8, 38);
    const st = THREE.MathUtils.clamp(sideDist / 32, 0, 1);
    const rise = THREE.MathUtils.smoothstep(st, 0.0, 0.55);
    const backSlope = 1.0 - 0.78 * THREE.MathUtils.smoothstep(st, 0.50, 1.0);
    sideNorm = rise * backSlope * zFade;
  }

  let backNorm = 0;
  if (z < -35) {
    const backDist = -35 - z;
    const bt = THREE.MathUtils.clamp(backDist / 29, 0, 1);
    const rise = THREE.MathUtils.smoothstep(bt, 0.0, 0.55);
    const backSlope = 1.0 - 0.78 * THREE.MathUtils.smoothstep(bt, 0.50, 1.0);
    backNorm = rise * backSlope;
  }

  if (sideNorm > 0 || backNorm > 0) {
    // Screen-blend side and back hills so the outer corners stay low and smoothly rounded
    const rimNorm = 1.0 - (1.0 - sideNorm) * (1.0 - backNorm);
    const hillUndulation = 1.0 + 0.12 * Math.sin(x * 0.085 + 0.6) * Math.cos(z * 0.085 - 0.4);
    h += rimNorm * 7.2 * hillUndulation;
  }

  // Subtle organic ground mounding around inland/coastal karst bases so cliffs seat cleanly
  for (let i = 0; i < KARST_FORMATIONS.length; i++) {
    const [cx, cz, rx, , rz] = KARST_FORMATIONS[i];
    if (cz > 34) continue; // Keep offshore sea-stack seabed flat
    const nx = (x - cx) / rx;
    const nz = (z - cz) / rz;
    const rNorm = Math.hypot(nx, nz);
    if (rNorm < 1.65) {
      const skirt = 1.0 - THREE.MathUtils.smoothstep(rNorm, 0.85, 1.65);
      h += skirt * 1.45;
    }
  }

  // Smooth terrace for the cliffside mushroom balloon launch pad
  const dx = x - BALLOON_PAD.x;
  const dz = z - BALLOON_PAD.z;
  const padDist = Math.hypot(dx, dz);
  if (padDist < BALLOON_PAD.radius + 7.5) {
    const blend = 1.0 - THREE.MathUtils.smoothstep(padDist, BALLOON_PAD.radius + 0.1, BALLOON_PAD.radius + 7.5);
    h = THREE.MathUtils.lerp(h, BALLOON_PAD.y, blend);
  }

  return h;
}

function loadRepeatTexture(loader: THREE.TextureLoader, path: string, repeat: number, isColor: boolean): THREE.Texture {
  const tex = loader.load(path);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}

export class CoveEnvironment {
  public readonly group = new THREE.Group();
  public readonly cliffMeshes: THREE.Mesh[] = [];
  public terrainMesh!: THREE.Mesh;
  public waterMesh!: THREE.Mesh;
  public skyUniforms: {
    uRain: { value: number };
    uTime: { value: number };
  };
  private waterGeo!: THREE.PlaneGeometry;
  private waterBaseY!: Float32Array;
  private rainLines!: THREE.LineSegments;
  private rainPositions!: Float32Array;
  private bioMotes!: THREE.Points;
  private bioPositions!: Float32Array;
  private bubblePoints!: THREE.Points;
  private bubblePositions!: Float32Array;

  constructor(scene: THREE.Scene) {
    this.skyUniforms = {
      uRain: { value: 0 },
      uTime: { value: 0 },
    };

    const texLoader = new THREE.TextureLoader();
    this.buildSkyDome();
    this.buildTerrain(texLoader);
    this.buildKarstCliffs(texLoader);
    this.buildWater(texLoader);
    this.buildParticles();

    scene.add(this.group);
  }

  private buildSkyDome(): void {
    const skyGeo = new THREE.SphereGeometry(230, 32, 20);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uRain;
        uniform float uTime;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y, 0.0, 1.0);
          // Linear-space colors tuned for ACESFilmicToneMapping + sRGB output
          vec3 sunnyZenith = vec3(0.012, 0.145, 0.58);
          vec3 sunnyHorizon = vec3(0.042, 0.285, 0.72);
          vec3 rainZenith = vec3(0.06, 0.14, 0.24);
          vec3 rainHorizon = vec3(0.18, 0.30, 0.38);
          vec3 zenith = mix(sunnyZenith, rainZenith, uRain);
          vec3 horizon = mix(sunnyHorizon, rainHorizon, uRain);
          vec3 col = mix(horizon, zenith, pow(h, 0.55));

          // Subtle, tightly contained sun disc with minimal glare
          vec3 sunDir = normalize(vec3(0.42, 0.56, 0.55));
          float sunDot = max(dot(dir, sunDir), 0.0);
          col += vec3(0.85, 0.82, 0.68) * pow(sunDot, 220.0) * 0.12 * (1.0 - uRain * 0.9);
          col += vec3(0.88, 0.85, 0.74) * smoothstep(0.9988, 0.9997, sunDot) * 0.32 * (1.0 - uRain * 0.92);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const sky = new THREE.Mesh(skyGeo, skyMat);
    this.group.add(sky);
  }

  private buildTerrain(loader: THREE.TextureLoader): void {
    const sizeX = 128;
    const sizeZ = 128;
    const segs = 160;
    const geo = new THREE.PlaneGeometry(sizeX, sizeZ, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const splats = new Float32Array(pos.count * 4);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);
    }
    geo.computeVertexNormals();

    const norm = geo.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ny = norm.getY(i);

      const shoreZ = getShorelineZ(x);
      const distSea = z - shoreZ;

      let wSeabed = THREE.MathUtils.smoothstep(distSea, -1.5, 4.5);
      let wJungle = THREE.MathUtils.smoothstep(-distSea, 8.0, 17.0);
      let wCliff = THREE.MathUtils.smoothstep(0.78 - ny, 0.0, 0.28);
      if (y > 5.5) wCliff = Math.max(wCliff, THREE.MathUtils.smoothstep(y, 5.5, 9.5));

      let wSand = Math.max(0, 1.0 - Math.max(wSeabed, wJungle));
      const baseSum = wSeabed + wSand + wJungle + 1e-4;
      wSeabed /= baseSum;
      wSand /= baseSum;
      wJungle /= baseSum;

      // Blend cliff over top
      wSeabed *= 1 - wCliff;
      wSand *= 1 - wCliff;
      wJungle *= 1 - wCliff;

      splats[i * 4 + 0] = wSeabed;
      splats[i * 4 + 1] = wSand;
      splats[i * 4 + 2] = wJungle;
      splats[i * 4 + 3] = wCliff;
    }
    geo.setAttribute('aSplat', new THREE.BufferAttribute(splats, 4));

    const texSeabed = loadRepeatTexture(loader, 'assets/textures/seabed.png', 18, true);
    const texSand = loadRepeatTexture(loader, 'assets/textures/sand.png', 18, true);
    const texJungle = loadRepeatTexture(loader, 'assets/textures/jungle_floor.png', 18, true);
    const texLimestone = loadRepeatTexture(loader, 'assets/textures/limestone.png', 14, true);

    const mat = new THREE.MeshStandardMaterial({
      roughness: 0.88,
      metalness: 0.02,
      map: texSand,
    });

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTexSeabed = { value: texSeabed };
      shader.uniforms.uTexSand = { value: texSand };
      shader.uniforms.uTexJungle = { value: texJungle };
      shader.uniforms.uTexLimestone = { value: texLimestone };

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           attribute vec4 aSplat;
           varying vec4 vSplat;
           varying vec2 vTerrainUv;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vSplat = aSplat;
           vTerrainUv = uv * 18.0;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform sampler2D uTexSeabed;
           uniform sampler2D uTexSand;
           uniform sampler2D uTexJungle;
           uniform sampler2D uTexLimestone;
           varying vec4 vSplat;
           varying vec2 vTerrainUv;`
        )
        .replace(
          '#include <map_fragment>',
          `vec4 cSea = texture2D(uTexSeabed, vTerrainUv);
           vec4 cSand = texture2D(uTexSand, vTerrainUv);
           vec4 cJng = texture2D(uTexJungle, vTerrainUv);
           vec4 cLim = texture2D(uTexLimestone, vTerrainUv * 0.8);
           vec4 blended = cSea * vSplat.x + cSand * vSplat.y + cJng * vSplat.z + cLim * vSplat.w;
           diffuseColor *= blended;`
        );
    };

    this.terrainMesh = new THREE.Mesh(geo, mat);
    this.terrainMesh.receiveShadow = true;
    this.group.add(this.terrainMesh);
  }

  private buildKarstCliffs(loader: THREE.TextureLoader): void {
    const texAlbedo = loadRepeatTexture(loader, 'assets/textures/limestone.png', 3, true);
    const texNormal = loadRepeatTexture(loader, 'assets/textures/limestone_normal.png', 3, false);
    const texRough = loadRepeatTexture(loader, 'assets/textures/limestone_roughness.png', 3, false);

    const cliffMat = new THREE.MeshStandardMaterial({
      map: texAlbedo,
      normalMap: texNormal,
      roughnessMap: texRough,
      roughness: 0.92,
    });

    const foliageCapMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ffffff'),
      emissive: new THREE.Color('#0c4a1a'),
      emissiveIntensity: 0.10,
      roughness: 0.52,
      metalness: 0.0,
      vertexColors: true,
    });

    const shadowLeafCol = new THREE.Color('#08451e');
    const midLeafCol = new THREE.Color('#18a638');
    const sunLeafCol = new THREE.Color('#a4f022');
    const peakLeafCol = new THREE.Color('#d2ff3d');
    const tmpCol = new THREE.Color();

    const makeFoliageGeo = (radius: number, seed: number): THREE.BufferGeometry => {
      const base = new THREE.IcosahedronGeometry(radius, 2);
      const fg = mergeVertices(base, 1e-4);
      base.dispose();
      const fp = fg.attributes.position as THREE.BufferAttribute;
      const colors = new Float32Array(fp.count * 3);
      for (let i = 0; i < fp.count; i++) {
        const vx = fp.getX(i);
        const vy = fp.getY(i);
        const vz = fp.getZ(i);
        const mottle = Math.sin(vx * 1.4 + seed) * Math.cos(vz * 1.3 - seed);
        const bump = 1.0 + mottle * 0.14;
        fp.setXYZ(i, vx * bump, vy * bump, vz * bump);
        const hRaw = THREE.MathUtils.clamp((vy / Math.max(0.01, radius) + 1.0) * 0.5, 0, 1);
        const t = THREE.MathUtils.clamp(hRaw * 0.88 + mottle * 0.10 + 0.05, 0, 1);
        if (t < 0.38) {
          tmpCol.copy(shadowLeafCol).lerp(midLeafCol, t / 0.38);
        } else if (t < 0.74) {
          tmpCol.copy(midLeafCol).lerp(sunLeafCol, (t - 0.38) / 0.36);
        } else {
          tmpCol.copy(sunLeafCol).lerp(peakLeafCol, (t - 0.74) / 0.26);
        }
        colors[i * 3 + 0] = tmpCol.r;
        colors[i * 3 + 1] = tmpCol.g;
        colors[i * 3 + 2] = tmpCol.b;
      }
      fg.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      fg.computeVertexNormals();
      return fg;
    };

    KARST_FORMATIONS.forEach(([cx, cz, rx, ry, rz], idx) => {
      const g = new THREE.SphereGeometry(1, 36, 24);
      const p = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const ux = p.getX(i);
        const uy = p.getY(i);
        const uz = p.getZ(i);
        const horizLen = Math.hypot(ux, uz);
        const dirX = horizLen > 1e-5 ? ux / horizLen : 0;
        const dirZ = horizLen > 1e-5 ? uz / horizLen : 0;

        // C1-continuous vertical profile: rounded karst crown above, broad flared base below
        let baseR: number;
        if (uy >= 0) {
          baseR = Math.sqrt(Math.max(0, 1 - uy * uy)) * (1.0 - 0.16 * THREE.MathUtils.smoothstep(uy, 0.0, 0.85));
        } else {
          const flare = 1.0 + 0.30 * THREE.MathUtils.smoothstep(-uy, 0.0, 0.85);
          const capClose = 1.0 - THREE.MathUtils.smoothstep(-uy, 0.92, 1.0);
          baseR = flare * capClose;
        }

        // Organic limestone strata & karst surface undulations (smooth near poles)
        const poleFade = Math.min(1, horizLen * 3.0);
        const strata =
          (Math.sin(uy * 8.5 + idx * 1.3) * 0.04 +
            Math.sin(dirX * 3.8 + idx) * Math.cos(dirZ * 3.5 - idx) * 0.11 +
            Math.sin(dirX * 6.8 - dirZ * 6.2 + uy * 3.6) * 0.035) *
          poleFade;
        const r = Math.max(0, baseR * (1.0 + strata));

        const vx = dirX * r * rx;
        const vz = dirZ * r * rz;
        const vy = (0.46 + uy * 0.54 - Math.pow(Math.max(0, -uy), 2) * 0.24) * ry;
        p.setXYZ(i, vx, vy, vz);
      }
      g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, cliffMat);
      const baseY = getTerrainHeight(cx, cz) - 2.0;
      mesh.position.set(cx, baseY, cz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      this.cliffMeshes.push(mesh);

      // Multi-layered bushy tropical greenery clusters across the cliff crown
      const centerCap = new THREE.Mesh(makeFoliageGeo(rx * 0.54, idx * 1.7), foliageCapMat);
      centerCap.scale.set(1.0, 0.55, rz / rx);
      centerCap.position.set(cx, baseY + ry * 0.93, cz);
      centerCap.castShadow = true;
      this.group.add(centerCap);

      for (let t = 0; t < 5; t++) {
        const ang = idx * 1.4 + (t / 5) * Math.PI * 2;
        const radFrac = 0.36 + (t % 2) * 0.14;
        const lobe = new THREE.Mesh(makeFoliageGeo(rx * (0.34 - (t % 3) * 0.04), idx * 3.1 + t * 1.7), foliageCapMat);
        lobe.scale.set(1.0, 0.62, 0.94);
        lobe.position.set(
          cx + Math.cos(ang) * rx * radFrac,
          baseY + ry * (0.87 + (t % 2) * 0.06),
          cz + Math.sin(ang) * rz * radFrac
        );
        lobe.castShadow = true;
        this.group.add(lobe);
      }
    });
  }

  private buildWater(loader: THREE.TextureLoader): void {
    this.waterGeo = new THREE.PlaneGeometry(180, 128, 64, 48);
    this.waterGeo.rotateX(-Math.PI / 2);
    const pos = this.waterGeo.attributes.position as THREE.BufferAttribute;
    this.waterBaseY = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      this.waterBaseY[i] = pos.getY(i);
    }

    const normalTex = loadRepeatTexture(loader, 'assets/textures/seabed_normal.png', 16, false);
    const waterMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#22e3d8'),
      emissive: new THREE.Color('#094d5c'),
      emissiveIntensity: 0.28,
      roughness: 0.14,
      metalness: 0.12,
      normalMap: normalTex,
      normalScale: new THREE.Vector2(0.35, 0.35),
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });

    this.waterMesh = new THREE.Mesh(this.waterGeo, waterMat);
    this.waterMesh.position.set(0, WATER_LEVEL, 42);
    this.group.add(this.waterMesh);
  }

  private buildParticles(): void {
    // 1. Rain streaks
    const rainCount = 850;
    this.rainPositions = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const x = (Math.random() - 0.5) * 44;
      const y = Math.random() * 22;
      const z = (Math.random() - 0.5) * 44;
      this.rainPositions[i * 6 + 0] = x;
      this.rainPositions[i * 6 + 1] = y;
      this.rainPositions[i * 6 + 2] = z;
      this.rainPositions[i * 6 + 3] = x - 0.15;
      this.rainPositions[i * 6 + 4] = y - 0.85;
      this.rainPositions[i * 6 + 5] = z;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xbef2ff,
      transparent: true,
      opacity: 0,
    });
    this.rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.rainLines.frustumCulled = false;
    this.group.add(this.rainLines);

    // 2. Bioluminescent reef motes
    const bioCount = 180;
    this.bioPositions = new Float32Array(bioCount * 3);
    for (let i = 0; i < bioCount; i++) {
      const x = (Math.random() - 0.5) * 46;
      const z = 10 + Math.random() * 26;
      const y = getTerrainHeight(x, z) + 0.4 + Math.random() * 2.2;
      this.bioPositions[i * 3 + 0] = x;
      this.bioPositions[i * 3 + 1] = Math.min(-0.25, y);
      this.bioPositions[i * 3 + 2] = z;
    }
    const bioGeo = new THREE.BufferGeometry();
    bioGeo.setAttribute('position', new THREE.BufferAttribute(this.bioPositions, 3));
    const bioMat = new THREE.PointsMaterial({
      color: 0x58ffd9,
      size: 0.18,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.bioMotes = new THREE.Points(bioGeo, bioMat);
    this.group.add(this.bioMotes);

    // 3. Underwater bubbles
    const bCount = 110;
    this.bubblePositions = new Float32Array(bCount * 3);
    for (let i = 0; i < bCount; i++) {
      const x = (Math.random() - 0.5) * 40;
      const z = 11 + Math.random() * 22;
      const floor = getTerrainHeight(x, z);
      this.bubblePositions[i * 3 + 0] = x;
      this.bubblePositions[i * 3 + 1] = floor + Math.random() * Math.max(0.5, -floor);
      this.bubblePositions[i * 3 + 2] = z;
    }
    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.BufferAttribute(this.bubblePositions, 3));
    const bMat = new THREE.PointsMaterial({
      color: 0xe6ffff,
      size: 0.12,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    });
    this.bubblePoints = new THREE.Points(bGeo, bMat);
    this.group.add(this.bubblePoints);
  }

  public update(time: number, dt: number, playerX: number, playerZ: number, rainFactor: number): void {
    this.skyUniforms.uTime.value = time;
    this.skyUniforms.uRain.value = rainFactor;

    // Gentle wave motion on water surface
    const wPos = this.waterGeo.attributes.position as THREE.BufferAttribute;
    const amp = 0.08 + rainFactor * 0.07;
    for (let i = 0; i < wPos.count; i++) {
      const wx = wPos.getX(i);
      const wz = wPos.getZ(i);
      const wave = Math.sin(wx * 0.25 + time * 1.9) * Math.cos(wz * 0.22 + time * 1.5) * amp;
      wPos.setY(i, this.waterBaseY[i] + wave);
    }
    wPos.needsUpdate = true;

    // Rain streak animation centered around player
    const rMat = this.rainLines.material as THREE.LineBasicMaterial;
    rMat.opacity = rainFactor * 0.58;
    this.rainLines.visible = rainFactor > 0.02;
    if (this.rainLines.visible) {
      this.rainLines.position.set(playerX, 0, playerZ);
      const rPos = this.rainLines.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < this.rainPositions.length; i += 6) {
        this.rainPositions[i + 1] -= dt * 24;
        this.rainPositions[i + 4] -= dt * 24;
        if (this.rainPositions[i + 1] < -1) {
          const ny = 20 + Math.random() * 4;
          this.rainPositions[i + 1] = ny;
          this.rainPositions[i + 4] = ny - 0.85;
        }
      }
      rPos.needsUpdate = true;
    }

    // Bioluminescent motes drift
    const mPos = this.bioMotes.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < this.bioPositions.length; i += 3) {
      this.bioPositions[i + 1] += Math.sin(time * 1.6 + i) * dt * 0.14;
    }
    mPos.needsUpdate = true;

    // Rising bubbles
    const bPos = this.bubblePoints.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < this.bubblePositions.length; i += 3) {
      this.bubblePositions[i + 1] += dt * 1.25;
      if (this.bubblePositions[i + 1] > -0.1) {
        const floor = getTerrainHeight(this.bubblePositions[i], this.bubblePositions[i + 2]);
        this.bubblePositions[i + 1] = Math.min(-0.4, floor + 0.1);
      }
    }
    bPos.needsUpdate = true;
  }
}
