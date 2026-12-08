import * as THREE from 'three';
import { CAMERA_RAIL_POINTS, LOOK_RAIL_POINTS } from './waypoints';

export interface CameraTargetPose {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
  fov?: number;
}

const MAX_DRAG_YAW_RAD = THREE.MathUtils.degToRad(14);
const MAX_DRAG_PITCH_RAD = THREE.MathUtils.degToRad(7);

/**
 * Hybrid Camera Director:
 * - Primary path: scroll-driven authored Catmull-Rom journey through campus waypoints.
 * - Direct destinations: smooth focus onto clickable architectural suites without fighting scroll.
 * - Optional bounded drag-peek: constrained yaw/pitch (±14° / ±7°) that decays smoothly back
 *   to neutral whenever scroll resumes so manual look-around never fights the scroll rail.
 */
export class CameraDirector {
  private readonly camRail: THREE.CatmullRomCurve3;
  private readonly lookRail: THREE.CatmullRomCurve3;

  private readonly desiredPos = new THREE.Vector3();
  private readonly desiredLookAt = new THREE.Vector3();
  private readonly currentLookAt = new THREE.Vector3();
  private readonly offsetVec = new THREE.Vector3();

  private readonly pointer = new THREE.Vector2(0, 0);
  private readonly smoothPointer = new THREE.Vector2(0, 0);

  private targetProgress = 0;
  private smoothedProgress = 0;
  private destinationPose: CameraTargetPose | null = null;
  private fixedOverride: CameraTargetPose | null = null;

  // Bounded drag-peek state
  private dragYaw = 0;
  private dragPitch = 0;
  private isDragging = false;
  private baseFov = 42;

  constructor(camera: THREE.PerspectiveCamera, fixedOverride: CameraTargetPose | null = null) {
    this.fixedOverride = fixedOverride;

    this.camRail = new THREE.CatmullRomCurve3(CAMERA_RAIL_POINTS, false, 'centripetal', 0.5);
    this.lookRail = new THREE.CatmullRomCurve3(LOOK_RAIL_POINTS, false, 'centripetal', 0.5);

    if (fixedOverride) {
      camera.position.copy(fixedOverride.position);
      this.currentLookAt.copy(fixedOverride.lookAt);
    } else {
      this.camRail.getPoint(0, camera.position);
      this.lookRail.getPoint(0, this.currentLookAt);
    }
    camera.lookAt(this.currentLookAt);
  }

  public setBaseFov(fov: number): void {
    this.baseFov = fov;
  }

  public setProgress(p: number): void {
    const next = Math.min(1, Math.max(0, p));
    // Any meaningful scroll progress smoothly recenter bounded drag-peek so drag never fights scroll
    if (Math.abs(next - this.targetProgress) > 0.0015 && !this.isDragging) {
      this.dragYaw *= 0.82;
      this.dragPitch *= 0.82;
    }
    this.targetProgress = next;
  }

  public getSmoothedProgress(): number {
    return this.smoothedProgress;
  }

  public setDestination(pose: CameraTargetPose | null): void {
    this.destinationPose = pose
      ? {
          position: pose.position.clone(),
          lookAt: pose.lookAt.clone(),
          fov: pose.fov,
        }
      : null;
    // Reset bounded drag-peek when entering or leaving a destination
    this.dragYaw = 0;
    this.dragPitch = 0;
  }

  public setPointerNdc(x: number, y: number): void {
    this.pointer.set(x, y);
  }

  public clearPointer(): void {
    this.pointer.set(0, 0);
  }

  public setDragging(dragging: boolean): void {
    this.isDragging = dragging;
  }

  public applyDragDelta(dxNorm: number, dyNorm: number): void {
    if (this.destinationPose || this.fixedOverride) return;
    this.dragYaw = THREE.MathUtils.clamp(
      this.dragYaw - dxNorm * 0.85,
      -MAX_DRAG_YAW_RAD,
      MAX_DRAG_YAW_RAD
    );
    this.dragPitch = THREE.MathUtils.clamp(
      this.dragPitch + dyNorm * 0.55,
      -MAX_DRAG_PITCH_RAD,
      MAX_DRAG_PITCH_RAD
    );
  }

  public update(camera: THREE.PerspectiveCamera, dt: number, reducedMotion: boolean): void {
    if (this.fixedOverride) {
      camera.position.copy(this.fixedOverride.position);
      camera.lookAt(this.fixedOverride.lookAt);
      return;
    }

    const damp = reducedMotion ? 1 : 1 - Math.exp(-7.5 * dt);
    this.smoothedProgress += (this.targetProgress - this.smoothedProgress) * damp;

    let targetFov = this.baseFov;

    if (this.destinationPose) {
      this.desiredPos.copy(this.destinationPose.position);
      this.desiredLookAt.copy(this.destinationPose.lookAt);
      if (this.destinationPose.fov) {
        targetFov = this.destinationPose.fov;
      }
    } else {
      this.camRail.getPoint(this.smoothedProgress, this.desiredPos);
      this.lookRail.getPoint(this.smoothedProgress, this.desiredLookAt);

      // Gentle rooftop overview FOV breathing
      if (this.smoothedProgress > 0.82) {
        const t = (this.smoothedProgress - 0.82) / 0.18;
        targetFov = this.baseFov + t * 2.0;
      }

      if (!reducedMotion) {
        // Decay bounded drag-peek gradually when not actively dragging
        if (!this.isDragging && (Math.abs(this.dragYaw) > 0.0005 || Math.abs(this.dragPitch) > 0.0005)) {
          const decay = Math.exp(-2.2 * dt);
          this.dragYaw *= decay;
          this.dragPitch *= decay;
        }

        // Apply bounded drag orbit around lookAt target
        if (Math.abs(this.dragYaw) > 0.0005 || Math.abs(this.dragPitch) > 0.0005) {
          this.offsetVec.copy(this.desiredPos).sub(this.desiredLookAt);
          this.offsetVec.applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.dragYaw);
          this.offsetVec.y = Math.max(2.2, this.offsetVec.y + Math.sin(this.dragPitch) * 6.0);
          this.desiredPos.copy(this.desiredLookAt).add(this.offsetVec);
        }

        // Subtle bounded pointer look-ahead (±4.5°)
        this.smoothPointer.x += (this.pointer.x - this.smoothPointer.x) * Math.min(1, dt * 4.5);
        this.smoothPointer.y += (this.pointer.y - this.smoothPointer.y) * Math.min(1, dt * 4.5);

        const lookDist = this.desiredPos.distanceTo(this.desiredLookAt);
        const maxOffset = Math.tan(THREE.MathUtils.degToRad(4.5)) * Math.min(lookDist, 14);
        this.desiredLookAt.x += this.smoothPointer.x * maxOffset;
        this.desiredLookAt.y += this.smoothPointer.y * (maxOffset * 0.45);
      }
    }

    camera.position.lerp(this.desiredPos, damp);
    this.currentLookAt.lerp(this.desiredLookAt, damp);
    camera.lookAt(this.currentLookAt);

    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * damp;
      camera.updateProjectionMatrix();
    }
  }
}
