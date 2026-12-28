// The drawn look of the whole game: clean colours, one shade with a sharp edge, and black lines round people and things.
// It changes the shader parts that every lit surface of three.js is made of, so new surfaces are drawn the same way by themselves.
import * as THREE from './three.module.min.js';
const C = THREE.ShaderChunk;

// the sun decides between light and shade, the light from behind gives a thin bright edge; nothing else is added up
const CALL = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
const [other, dir] = C.lights_fragment_begin.split('DirectionalLight directionalLight;');
C.lights_fragment_begin = `
#define TK_INK
#ifndef TK_EDGE
  #define TK_EDGE 0.16
#endif
float tkSun = 1.0, tkRim = 0.0, tkGlint = 0.0, tkD = 1.0; vec3 tkAll = vec3(1.0);
` + other + 'DirectionalLight directionalLight;' + dir
  .replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); tkAll = directLight.color;')
  .replace(CALL, `{
    // people are lit as a cartoonist draws them: always from the upper left of the picture, wherever the camera stands
    #ifdef TK_KEY
      float d = dot( geometryNormal, normalize( TK_KEY ) ) - 0.06;
    #else
      float d = dot( geometryNormal, directLight.direction );
    #endif
    #if UNROLLED_LOOP_INDEX == 0
      float w = clamp( fwidth( d ), 0.012, 0.08 ); tkD = d; tkSun = smoothstep( -w, w, d - TK_EDGE ) * smoothstep( 0.42, 0.62, directLight.color.r / max( tkAll.r, 1e-4 ) );
      #ifdef TK_SHINE
        float h = dot( geometryNormal, normalize( directLight.direction + geometryViewDir ) ); tkGlint = smoothstep( 0.0, 0.012, h - TK_SHINE ) * tkSun;
      #endif
    #endif
  }`);
C.lights_fragment_maps = ''; C.lights_fragment_end = '';
C.opaque_fragment = `
#ifdef TK_INK
  #ifndef TK_SHADE
    #define TK_SHADE vec3( 0.56, 0.55, 0.72 )
  #endif
  outgoingLight = diffuseColor.rgb * mix( TK_SHADE, vec3( 1.0 ), tkSun );
  // people also get a lighter step where the light meets them straight on
  #ifdef TK_KEY
    outgoingLight = mix( outgoingLight, min( outgoingLight * 1.12 + 0.03, vec3( 1.0 ) ), smoothstep( 0.70, 0.74, tkD ) * 0.6 );
  #endif
  outgoingLight += totalEmissiveRadiance;
  #ifdef TK_SHINE
    outgoingLight = mix( outgoingLight, vec3( 1.0 ), tkGlint * 0.55 );
  #endif
#endif
` + C.opaque_fragment;

// the black line: the same shape once more from inside, a little thicker; as wide on the screen as a pen stroke, thinner far away and where `tkThin` says so
export const line = new THREE.MeshBasicMaterial({ color: '#16131c', side: THREE.BackSide }); line.name = 'line';
export const PEN = { value: .0022 };
line.onBeforeCompile = s => { s.uniforms.tkPen = PEN; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float tkPen;\nattribute float tkThin;').replace('#include <project_vertex>', `#include <project_vertex>
  { float far = -mvPosition.z; mvPosition.xyz -= normalize(transformedNormal) * clamp(far * tkPen, 0.0012, 0.0085) * (1.0 - tkThin); gl_Position = projectionMatrix * mvPosition; }`); };
