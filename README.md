# 3D PCB Viewer & Editor

A high-performance, React-based 3D PCB Viewer demonstrating advanced imperative Three.js techniques without React Three Fiber.

## 🚀 Features

- **Engine**: Custom Vanilla Three.js engine integrated into React.
- **Rendering**: 
  - **Instancing**: Renders 100+ pads with a single draw call using `InstancedMesh`.
  - **Shaders**: `ShaderMaterial` with procedural Brushed Copper noise and Metallic PBR lighting.
  - **Edges**: `EdgesGeometry` + `LineSegments` per instance using parallel `InstancedMesh`.
  - **Holes**: Through-hole simulation using cylinder subtraction logic (visual representation as black cylinders).
- **Architecture**:
  - **Layers**: Dedicated Top/Bottom groups with Z-offsets to perfectly mitigate Z-Fighting between copper and board.
  - **Managers**: Modular managers for Pads, Traces, and Holes.
  - **Interactions**: Raycaster-based Picking, Hover effects (Uniform updates), and TransformControls for editing.
- **Persistence**: JSON Export/Import schema.

## 🛠 Performance Strategy

### Instancing
To render hundreds of SMD pads efficiently, we utilize `THREE.InstancedMesh`. 
- **Draw Calls**: Instead of N draw calls for N pads, we use **1** draw call.
- **Updates**: Matrices are updated directly via `setMatrixAt` and `instanceMatrix.needsUpdate`.
- **Selection**: We allow selecting individual instances. Upon selection, a dummy `Object3D` is synced with the instance's matrix and attached to `TransformControls`. Changes to the dummy are propagated back to the `InstancedMesh`.

### Z-Fighting Mitigation
PCB renders often suffer from Z-Fighting where copper traces lie perfectly coplanar with the board substrate.
- **Strategy**: We divide the scene into `bottomLayer` and `topLayer` groups.
- `topLayer`: `position.z = thickness / 2 + 0.01`
- `bottomLayer`: `position.z = -thickness / 2 - 0.01`
- This epsilon offset ensures the GPU always rasterizes the copper on top of the substrate without needing expensive polygon offsets or depth bias hacking.

## 📦 Project Structure

```
src/
├── Engine/
│   └── ThreeEngine.js   # Main Engine Class (Scene, RAF, Renderer)
├── Primitives/
│   ├── Pad.js           # InstancedMesh Logic + Edges
│   ├── Trace.js         # Custom Extrusion + Wireframe
│   └── Hole.js          # Instanced Cylinder Logic
├── Shaders/
│   └── CopperShader.js  # GLSL Custom Material
├── Interactions/
│   ├── Raycaster.js     # Mouse Picking & Hover Uniforms
│   └── Controls.js      # Orbit & Transform Controls
├── Utils/
│   └── Serializer.js    # JSON Persistence
└── App.jsx              # React Glue & State
```

## 🏃‍♂️ Running

```bash
npm install
npm run dev
```
