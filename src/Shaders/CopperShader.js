import * as THREE from 'three';

const vertexShader = `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPosition;
varying vec3 vWorldPosition;

void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * mvPosition;
}
`;

const fragmentShader = `
uniform vec3 uColor;
uniform vec3 uHoverColor;
uniform vec3 uSelectColor;
uniform vec3 uHoverId; // ID of the hovered instance (or vec3(-1) if none)
uniform vec3 uSelectId; // ID of the selected instance
uniform float uTime;
uniform float uIsMask; // 1.0 if solder mask, 0.0 if raw copper

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPosition;
varying vec3 vWorldPosition;

// Simple pseudo-random
float rand(vec2 co){
    return fract(sin(dot(co.xy ,vec2(12.9898,78.233))) * 43758.5453);
}

// Brushed metal noise
float brushNoise(vec2 uv) {
    float n = rand(vec2(uv.y * 100.0, 0.0)); // Horizontal streaks
    return n * 0.2 + 0.8; 
}

void main() {
    // Basic PBR-like lighting
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewPosition);
    vec3 lightDir = normalize(vec3(50.0, 100.0, 50.0)); // Fixed light for now
    vec3 halfDir = normalize(lightDir + viewDir);

    float NdotL = max(dot(normal, lightDir), 0.0);
    float NdotH = max(dot(normal, halfDir), 0.0);
    
    // Base Color (Copper)
    vec3 baseCol = uColor;
    
    // Brushed effect
    float noise = brushNoise(vUv * vec2(1.0, 50.0)); // Stretch UVs
    baseCol *= noise;

    // Specular (Metallic)
    float spec = pow(NdotH, 32.0); // Shininess
    vec3 specular = vec3(1.0, 0.8, 0.6) * spec * 1.5; // Copper specular

    // Final Color
    vec3 finalColor = baseCol * (0.2 + 0.8 * NdotL) + specular;

    // Selection/Hover Logic (See note about IDs below)
    // For now, simple color mix based on uniforms matching logic usually done in vertex or passed as vVarying.
    // If we can't access instance ID easily in frag without custom attr, we'll implement that in Pad.js.
    // Placeholder for highlight:
    // gl_FragColor = vec4(finalColor, 1.0);
}
`;

const fullFragmentShader = `
uniform vec3 uBaseColor;
uniform vec3 uHoverId;
uniform vec3 uSelectId;
uniform float uTime;

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPosition;
varying vec3 vInstanceId; // Passed from vertex

// Noise function
float rand(vec2 n) { 
	return fract(sin(dot(n, vec2(12.9898, 4.1414))) * 43758.5453);
}

float noise(vec2 p){
	vec2 ip = floor(p);
	vec2 u = fract(p);
	u = u*u*(3.0-2.0*u);
	
	float res = mix(
		mix(rand(ip), rand(ip+vec2(1.0,0.0)), u.x),
		mix(rand(ip+vec2(0.0,1.0)), rand(ip+vec2(1.0,1.0)), u.x), u.y);
	return res;
}

void main() {
    // Brushed texture: High frequency noise stretched along one axis
    float brush = noise(vec2(vUv.x * 200.0, vUv.y * 5.0)) * 0.15 + 
                  noise(vec2(vUv.x * 100.0, vUv.y * 2.0)) * 0.1;
    
    vec3 copperColor = uBaseColor + vec3(brush * 0.2); // Add noise
    
    // Lighting wrapper
    vec3 normal = normalize(vNormal);
    vec3 lightDir = normalize(vec3(0.5, 1.0, 0.5));
    float diff = max(dot(normal, lightDir), 0.0);
    
    // Metallic highlight
    vec3 viewDir = normalize(vViewPosition);
    vec3 halfDir = normalize(lightDir + viewDir);
    float spec = pow(max(dot(normal, halfDir), 0.0), 64.0);
    
    vec3 finalColor = copperColor * (0.3 + 0.7 * diff) + vec3(1.0, 0.9, 0.8) * spec * 0.8;

    // Hover/Select Highlight
    // Check if vInstanceId matches uHoverId
    // IDs are vectors? "uniform uHovered (vec3 id)"
    // We'll compare distance.
    
    float isHovered = 1.0 - step(0.1, distance(vInstanceId, uHoverId)); // Exact match tolerance
    float isSelected = 1.0 - step(0.1, distance(vInstanceId, uSelectId));

    if (isHovered > 0.5) {
        finalColor += vec3(0.2, 0.2, 0.0); // Yellowish tint
    }
    
    if (isSelected > 0.5) {
        float pulse = sin(uTime * 5.0) * 0.5 + 0.5;
        finalColor += vec3(pulse * 0.5, 0.0, 0.0); // Red pulse
    }

    gl_FragColor = vec4(finalColor, 1.0);
}
`;

const fullVertexShader = `
attribute vec3 aInstanceId; // Custom attribute for ID
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPosition;
varying vec3 vInstanceId;

void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vInstanceId = aInstanceId;
    
    #ifdef USE_INSTANCING
        mat4 instanceMat = instanceMatrix;
        vec4 mvPosition = viewMatrix * modelMatrix * instanceMat * vec4(position, 1.0);
        
        // Correct normal
        // mat3 normalMatrix = inverse transpose of modelview...
        // Simplified:
        vNormal = (instanceMat * vec4(normal, 0.0)).xyz;
        vNormal = normalize(modelMatrix * vec4(vNormal, 0.0)).xyz; // This is getting complex.
        // Actually, just using built-in chunks is safer if allowed. 
        // But prompt implies "Custom Shaders".
        
    #else
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    #endif

    vViewPosition = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
}
`;

const copperVertex = `
#include <common>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>

attribute vec3 aInstanceId;
varying vec3 vInstanceId;
varying vec3 vNormal;
varying vec3 vViewPosition;
varying vec2 vUv;

void main() {
    vUv = uv;
    vInstanceId = aInstanceId;
    
    #include <skinbase_vertex>
    #include <begin_vertex>
    #include <morphtarget_vertex>
    #include <skinning_vertex>
    
    // INSTANCING LOGIC START
    #ifdef USE_INSTANCING
        // instanceMatrix is an attribute automatically available
        vec4 instancePosition = instanceMatrix * vec4(transformed, 1.0);
        transformed = instancePosition.xyz;
        
        // Normal adjustment (approximation)
        // Extract 3x3 rotation from instanceMatrix to rotate normal
        mat3 m = mat3( instanceMatrix );
        // normal = m * normal; 
        objectNormal = m * objectNormal;
        
    #endif
    // INSTANCING LOGIC END
    
    #include <project_vertex>
    #include <logdepthbuf_vertex>
    #include <clipping_planes_vertex>
    
    vNormal = normalize( normalMatrix * objectNormal );
    vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );
    vViewPosition = -mvPosition.xyz;
}
`;

const simpleInstancedVertex = `
attribute vec3 aInstanceId;
varying vec3 vInstanceId;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPosition;

void main() {
    vUv = uv;
    vInstanceId = aInstanceId;
    
    // Base position
    vec3 transformed = position;

    #ifdef USE_INSTANCING
        transformed = (instanceMatrix * vec4(transformed, 1.0)).xyz;
        
        // Rotate normal
        // Ignoring non-uniform scale impacts on normal for now for simplicity
        mat3 instanceRot = mat3(instanceMatrix);
        vec3 transformedNormal = instanceRot * normal;
    #else
        vec3 transformedNormal = normal;
    #endif

    vNormal = normalize(normalMatrix * transformedNormal); // view space normal

    vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    vViewPosition = -mvPosition.xyz;
}
`;

export const CopperMaterial = new THREE.ShaderMaterial({
    uniforms: {
        uBaseColor: { value: new THREE.Color(0xb87333) }, // Copper
        uHoverId: { value: new THREE.Vector3(-1, -1, -1) },
        uSelectId: { value: new THREE.Vector3(-1, -1, -1) },
        uTime: { value: 0 },
    },
    vertexShader: simpleInstancedVertex,
    fragmentShader: fullFragmentShader,
    side: THREE.DoubleSide
});
