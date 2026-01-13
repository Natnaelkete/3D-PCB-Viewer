import * as THREE from 'three';
import { CopperMaterial } from '../Shaders/CopperShader';

export class TraceManager {
    constructor() {
        this.headerTraceMaterial = CopperMaterial.clone();
        this.traces = []; // Store meshes
        this.group = new THREE.Group();
    }
    
    addTo(parent) {
        parent.add(this.group);
    }
    
    addTrace(id, points, width, layerZ) {
        if (points.length < 2) return;

        const path = new THREE.CurvePath();
        const vectors = points.map(p => new THREE.Vector3(p[0], p[1], 0));
        
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const uvs = [];
        const indices = [];
        
        // Simple line expansion (miter join would be best, but simple perp expansion is okay for v1)
        for (let i = 0; i < points.length - 1; i++) {
            const p1 = new THREE.Vector2(points[i][0], points[i][1]);
            const p2 = new THREE.Vector2(points[i+1][0], points[i+1][1]);
            
            const dir = p2.clone().sub(p1).normalize();
            const perp = new THREE.Vector2(-dir.y, dir.x).multiplyScalar(width / 2);
            
            // Quad vertices
            const v1 = p1.clone().add(perp);
            const v2 = p1.clone().sub(perp);
            const v3 = p2.clone().add(perp);
            const v4 = p2.clone().sub(perp);
            
            // Push positions (Z is 0 local, handled by group/mesh Z)
            const idx = i * 4;
            positions.push(v1.x, v1.y, 0,  v2.x, v2.y, 0,  v3.x, v3.y, 0,  v4.x, v4.y, 0);
            
            // UVs
            uvs.push(0, 0,  1, 0,  0, 1,  1, 1);
            
            // Indices (Two triangles)
            // 0, 1, 2,  1, 3, 2
            indices.push(idx, idx+1, idx+2,  idx+1, idx+3, idx+2);
        }
        
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geometry.setIndex(indices);
        geometry.computeVertexNormals();
        
        // Generate pseudo-ID
        const traceIdVec = new THREE.Vector3(Math.random(), Math.random(), Math.random());
        
        const count = geometry.attributes.position.count;
        const ids = new Float32Array(count * 3);
        for(let i=0; i<count; i++) {
            ids[i*3] = traceIdVec.x;
            ids[i*3+1] = traceIdVec.y;
            ids[i*3+2] = traceIdVec.z;
        }
        geometry.setAttribute('aInstanceId', new THREE.BufferAttribute(ids, 3));

        const mesh = new THREE.Mesh(geometry, this.headerTraceMaterial);
        mesh.position.z = layerZ;
        mesh.userData = { id, vecId: traceIdVec, points: points, width: width }; 
        
        // Add Edges
        const edgesGeo = new THREE.EdgesGeometry(geometry);
        const edges = new THREE.LineSegments(edgesGeo, new THREE.LineBasicMaterial({ color: 0x000000 }));
        mesh.add(edges);
        
        this.group.add(mesh);
        this.traces.push(mesh);
        return traceIdVec;
    }
    
    clear() {
        this.traces.forEach(mesh => {
            if (mesh.geometry) mesh.geometry.dispose();
            
            mesh.children.forEach(child => {
                 if (child.geometry) child.geometry.dispose();
                 if (child.material) child.material.dispose();
            });
        });
        this.group.clear();
        this.traces = [];
    }
}
