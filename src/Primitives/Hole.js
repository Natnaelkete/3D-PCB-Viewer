import * as THREE from 'three';

export class HoleManager {
    constructor(scene) {
        this.scene = scene;
        this.maxInstances = 500;
        this.count = 0;
        
        const geometry = new THREE.CylinderGeometry(1, 1, 1, 32);
        geometry.rotateX(Math.PI / 2);
        
        const material = new THREE.MeshBasicMaterial({ color: 0x000000 });
        
        this.mesh = new THREE.InstancedMesh(geometry, material, this.maxInstances);
        this.mesh.count = 0;
    }
    
    addTo(parent) {
        parent.add(this.mesh);
    }

    addHole(x, y, radius) {
        if (this.count >= this.maxInstances) return;

        const dummy = new THREE.Object3D();
        dummy.position.set(x, y, 0);
        dummy.scale.set(radius, radius, 2.0); 
        dummy.updateMatrix();

        this.mesh.setMatrixAt(this.count, dummy.matrix);
        this.count++;
        
        this.mesh.instanceMatrix.needsUpdate = true;
        this.mesh.count = this.count;
    }
    
    clear() {
        this.count = 0;
        this.mesh.count = 0;
    }
}
