import * as THREE from 'three';

export class RaycasterHandler {
    constructor(engine) {
        this.engine = engine;
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.selectedObject = null;
        this.selectedInstanceId = -1;
        this.hoveredObject = null;
        this.hoveredInstanceId = -1;
        
        // Callbacks
        this.onSelect = null;
        
        // Event Listeners
        this.engine.canvas.addEventListener('mousemove', this.onMouseMove.bind(this));
        this.engine.canvas.addEventListener('click', this.onClick.bind(this));
    }

    getIntersects() {
        this.raycaster.setFromCamera(this.mouse, this.engine.camera);
       
        const objects = [];
        this.engine.boardGroup.traverse((obj) => {
            if (obj.isMesh || obj.isInstancedMesh) objects.push(obj);
        });
        
        return this.raycaster.intersectObjects(objects, false);
    }

    onMouseMove(event) {
        const rect = this.engine.canvas.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        
        const intersects = this.getIntersects();
        
        if (intersects.length > 0) {
            const hit = intersects[0];
            let object = hit.object;
            const instanceId = hit.instanceId !== undefined ? hit.instanceId : -1;
            
            // Normalize: If hit LineSegments (Edges) inside a Trace Mesh, use parent
            if (object.type === 'LineSegments' && object.parent && object.parent.userData && object.parent.userData.vecId) {
                object = object.parent;
            }
            
            // Hover logic
            if (this.hoveredObject !== object || this.hoveredInstanceId !== instanceId) {
                // Clear previous hover
                this.updateUniforms(this.hoveredObject, 'uHoverId', new THREE.Vector3(-1, -1, -1));
                
                this.hoveredObject = object;
                this.hoveredInstanceId = instanceId;
                
                this.engine.canvas.style.cursor = 'pointer';
                
                // Set new hover
                const idVec = this.getIdVec(object, instanceId);
                this.updateUniforms(object, 'uHoverId', idVec);
            }
        } else {
            if (this.hoveredObject) {
                this.updateUniforms(this.hoveredObject, 'uHoverId', new THREE.Vector3(-1, -1, -1));
                this.hoveredObject = null;
                this.hoveredInstanceId = -1;
                this.engine.canvas.style.cursor = 'default';
            }
        }
    }

    onClick(event) {
        
        const intersects = this.getIntersects();
        
        if (intersects.length > 0) {
            const hit = intersects[0];
            let object = hit.object;
            const instanceId = hit.instanceId !== undefined ? hit.instanceId : -1;

            if (object.type === 'LineSegments' && object.parent && object.parent.userData && object.parent.userData.vecId) {
                object = object.parent;
            }
            
            this.forceSelect(object, instanceId);
        } else {
            this.clearSelection();
        }
    }
    
    forceSelect(object, instanceId) {
         // Clear previous
        if (this.selectedObject) {
            this.updateUniforms(this.selectedObject, 'uSelectId', new THREE.Vector3(-1, -1, -1));
        }

        this.selectedObject = object;
        this.selectedInstanceId = instanceId;
        
        const idVec = this.getIdVec(object, instanceId);
        this.updateUniforms(object, 'uSelectId', idVec);
        
        if (this.onSelect) {
            this.onSelect(object, instanceId);
        }
    }
    
    clearSelection() {
         if (this.selectedObject) {
            this.updateUniforms(this.selectedObject, 'uSelectId', new THREE.Vector3(-1, -1, -1));
        }
        this.selectedObject = null;
        this.selectedInstanceId = -1;
        
        if (this.onSelect) this.onSelect(null, -1);
    }

    getIdVec(object, instanceId) {
        // If InstancedMesh, get from attribute
        if (object.isInstancedMesh && instanceId !== -1) {
            const attr = object.geometry.attributes.aInstanceId;
            if (attr) {
                return new THREE.Vector3(
                    attr.getX(instanceId),
                    attr.getY(instanceId),
                    attr.getZ(instanceId)
                );
            }
        } else if (object.userData.vecId) {
            return object.userData.vecId;
        }
        return new THREE.Vector3(-1, -1, -1);
    }

    updateUniforms(object, uniformName, value) {
        if (!object) return;
        if (object.material && object.material.uniforms && object.material.uniforms[uniformName]) {
            object.material.uniforms[uniformName].value.copy(value);
            // object.material.needsUpdate = true; 
        }
    }
}
