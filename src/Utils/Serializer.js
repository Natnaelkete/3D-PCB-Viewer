import * as THREE from 'three';

export class Serializer {
    constructor(engine) {
        this.engine = engine;
    }

    serialize() {
        const data = {
            board: {
                width: 100, 
                height: 80,
                thickness: 1.6
            },
            components: []
        };

        // Serialize Pads
        const padManager = this.engine.padManager;
        const dummy = new THREE.Object3D();
        
        for (let i = 0; i < padManager.count; i++) {
            padManager.mesh.getMatrixAt(i, dummy.matrix);
            dummy.matrix.decompose(dummy.position, dummy.quaternion, dummy.scale);
            
            let foundId = `pad_${i}`;
            for (const [key, val] of padManager.idToIndex.entries()) {
                if (val.index === i) {
                    foundId = key;
                    break;
                }
            }
            
            data.components.push({
                id: foundId,
                type: 'pad_rect',
                pos: [dummy.position.x, dummy.position.y, dummy.position.z],
                size: [dummy.scale.x, dummy.scale.y], // Rotation?
                rot: dummy.rotation.z
            });
        }

        // Serialize Traces
        const traceManager = this.engine.traceManager;
        traceManager.traces.forEach(mesh => {
            
            if(mesh.userData && mesh.userData.points) {
                 data.components.push({
                    id: mesh.userData.id || `trace_${Math.random()}`,
                    type: 'trace',
                    points: mesh.userData.points,
                    width: mesh.userData.width || 0.5
                });
            }
        });

        return JSON.stringify(data, null, 2);
    }

    deserialize(jsonString) {
        try {
            const data = JSON.parse(jsonString);
            
            this.engine.clear();
            
            if (Array.isArray(data.components)) {
                data.components.forEach(comp => {
                    if (comp.type === 'pad_rect' || comp.type === 'smd_rect') {
                        // pos is [x,y,z]
                        const [x, y, z] = comp.pos || [0,0,0];
                        const [w, h] = comp.size || [1,1];
                        const rot = comp.rot || 0;
                        this.engine.padManager.addPad(comp.id, x, y, z, w, h, rot);
                    } else if (comp.type === 'trace' || comp.type === 'path') {
                        const points = comp.points;
                        const width = comp.width || 0.5;
                        this.engine.traceManager.addTrace(comp.id, points, width, 0);
                        
                        const lastMesh = this.engine.traceManager.traces[this.engine.traceManager.traces.length - 1];
                        if(lastMesh) {
                            lastMesh.userData.points = points;
                            lastMesh.userData.width = width;
                            lastMesh.userData.id = comp.id;
                        }
                    }
                });
            }
            
        } catch (e) {
            console.error("Failed to load JSON", e);
        }
    }
}
