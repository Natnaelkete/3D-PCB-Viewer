import * as THREE from 'three';
import { CopperMaterial } from '../Shaders/CopperShader';

export class PadManager {
    constructor(scene) {
        this.scene = scene;
        this.maxInstances = 1000;
        this.count = 0;
        
        const geometry = new THREE.BoxGeometry(1, 1, 1);
        
        // Custom attribute for IDs
        const aInstanceId = new Float32Array(this.maxInstances * 3);
        const attribute = new THREE.InstancedBufferAttribute(aInstanceId, 3);
        geometry.setAttribute('aInstanceId', attribute);

        this.mesh = new THREE.InstancedMesh(geometry, CopperMaterial.clone(), this.maxInstances);
        this.mesh.count = 0;
        
        // Edges
        const edgesGeo = new THREE.EdgesGeometry(geometry);
        const edgesMat = new THREE.LineBasicMaterial({ color: 0x000000 });
        this.edgesMesh = new THREE.InstancedMesh(edgesGeo, edgesMat, this.maxInstances);
        this.edgesMesh.count = 0;

        this.idToIndex = new Map();
    }
    
    addTo(parent) {
        parent.add(this.mesh);
        parent.add(this.edgesMesh);
    }

    addPad(id, x, y, z, width, height, rotation = 0) {
        if (this.count >= this.maxInstances) {
            console.warn('Max pads reached');
            return;
        }

        const dummy = new THREE.Object3D();
        dummy.position.set(x, y, z);
        dummy.scale.set(width, height, 0.1); 
        dummy.rotation.z = rotation;
        dummy.updateMatrix();

        this.mesh.setMatrixAt(this.count, dummy.matrix);
        this.edgesMesh.setMatrixAt(this.count, dummy.matrix);
        
        // Set ID
        const r = (this.count + 1) % 256; 
        const g = Math.floor((this.count + 1) / 256) % 256;
        const b = Math.floor((this.count + 1) / (256 * 256));
        const idVec = new THREE.Vector3(r/255, g/255, b/255);
        
        this.mesh.geometry.attributes.aInstanceId.setXYZ(this.count, idVec.x, idVec.y, idVec.z);
        
        this.idToIndex.set(id, { index: this.count, vecId: idVec, width, height });
        
        // Store data by index for reverse lookup
        if (!this.instanceData) this.instanceData = [];
        this.instanceData[this.count] = { id, width, height };
        
        this.count++;
        
        this.mesh.instanceMatrix.needsUpdate = true;
        this.mesh.geometry.attributes.aInstanceId.needsUpdate = true;
        this.mesh.count = this.count;
        
        this.edgesMesh.instanceMatrix.needsUpdate = true;
        this.edgesMesh.count = this.count;
        
        return idVec;
    }
    
    getPadData(index) {
        return this.instanceData ? this.instanceData[index] : null;
    }
    
    clear() {
        this.count = 0;
        this.mesh.count = 0;
        this.edgesMesh.count = 0;
        this.idToIndex.clear();
        this.instanceData = [];
    }
    
    // Updates matrix for both meshes
    updateMatrixAt(index, matrix) {
        this.mesh.setMatrixAt(index, matrix);
        this.edgesMesh.setMatrixAt(index, matrix);
        this.mesh.instanceMatrix.needsUpdate = true;
        this.edgesMesh.instanceMatrix.needsUpdate = true;
    }
}
