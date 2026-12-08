import * as THREE from 'three';
import { WING_STOPS, type WingId } from '../../data/portfolioData';

export interface JourneyWaypoint {
  id: WingId;
  scrollTarget: number;
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
  fov: number;
}

/**
 * Authored architectural waypoints aligned 1-to-1 with WING_STOPS in portfolioData.ts.
 * Coordinates match the stepped Innovation Campus centered at (0, 0, 0).
 */
export const JOURNEY_WAYPOINTS: JourneyWaypoint[] = [
  {
    id: 'arrival',
    scrollTarget: 0.0,
    position: new THREE.Vector3(27.5, 6.2, 31.0),
    lookAt: new THREE.Vector3(-1.2, 6.8, 0.5),
    fov: 42,
  },
  {
    id: 'north',
    scrollTarget: 0.27,
    position: new THREE.Vector3(-2.5, 6.6, 26.8),
    lookAt: new THREE.Vector3(-2.2, 6.4, 6.5),
    fov: 42,
  },
  {
    id: 'east',
    scrollTarget: 0.43,
    position: new THREE.Vector3(28.5, 7.2, -1.8),
    lookAt: new THREE.Vector3(8.5, 6.6, -2.5),
    fov: 42,
  },
  {
    id: 'south',
    scrollTarget: 0.58,
    position: new THREE.Vector3(0.5, 7.8, -26.5),
    lookAt: new THREE.Vector3(0.0, 6.8, -6.5),
    fov: 42,
  },
  {
    id: 'west',
    scrollTarget: 0.72,
    position: new THREE.Vector3(-28.0, 7.4, 0.5),
    lookAt: new THREE.Vector3(-9.0, 6.6, 0.2),
    fov: 42,
  },
  {
    id: 'rooftop',
    scrollTarget: 0.94,
    position: new THREE.Vector3(24.0, 21.8, 21.5),
    lookAt: new THREE.Vector3(1.4, 11.4, 1.0),
    fov: 44,
  },
];

/**
 * Smooth perimeter-and-ascent Catmull-Rom control points that pass cleanly around
 * all four architectural façades without clipping walls, trees, or terraces.
 */
export const CAMERA_RAIL_POINTS: THREE.Vector3[] = [
  new THREE.Vector3(27.5, 6.2, 31.0), // 0.00 Arrival Plaza (front-right 3/4)
  new THREE.Vector3(12.5, 5.8, 28.5), // Approach front entrance & atrium
  new THREE.Vector3(-2.5, 6.6, 26.8), // North Wing (Aegis / BrineLock)
  new THREE.Vector3(21.5, 7.0, 20.5), // NE corner sweep
  new THREE.Vector3(28.5, 7.2, -1.8), // East Wing (Topos AI)
  new THREE.Vector3(22.5, 7.6, -21.5), // SE corner sweep
  new THREE.Vector3(0.5, 7.8, -26.5), // South Wing (CampusIQ + terrace)
  new THREE.Vector3(-22.5, 7.6, -20.5), // SW corner sweep
  new THREE.Vector3(-28.0, 7.4, 0.5), // West Wing (KoshPramaan + brise-soleil)
  new THREE.Vector3(-14.5, 17.2, 18.5), // Rooftop ascent arc
  new THREE.Vector3(24.0, 21.8, 21.5), // Rooftop Pavilion & Pergola Terrace
];

export const LOOK_RAIL_POINTS: THREE.Vector3[] = [
  new THREE.Vector3(-1.2, 6.8, 0.5), // Arrival Plaza framing
  new THREE.Vector3(1.5, 6.2, 5.0), // Entrance & atrium
  new THREE.Vector3(-2.2, 6.4, 6.5), // North Wing
  new THREE.Vector3(3.0, 6.6, 2.0), // NE corner
  new THREE.Vector3(8.5, 6.6, -2.5), // East Wing
  new THREE.Vector3(3.0, 6.8, -3.0), // SE corner
  new THREE.Vector3(0.0, 6.8, -6.5), // South Wing
  new THREE.Vector3(-3.0, 6.8, -3.0), // SW corner
  new THREE.Vector3(-9.0, 6.6, 0.2), // West Wing
  new THREE.Vector3(0.5, 11.2, 0.5), // Ascent
  new THREE.Vector3(1.4, 11.4, 1.0), // Rooftop Terrace
];

/**
 * Deterministic wing lookup from normalized scroll progress [0..1]
 * using exact midpoints between WING_STOPS scroll targets.
 */
export function wingFromProgress(p: number): WingId {
  const clamped = Math.min(1, Math.max(0, p));
  for (let i = 0; i < WING_STOPS.length - 1; i++) {
    const mid = (WING_STOPS[i].scrollTarget + WING_STOPS[i + 1].scrollTarget) / 2;
    if (clamped < mid) {
      return WING_STOPS[i].id;
    }
  }
  return WING_STOPS[WING_STOPS.length - 1].id;
}

export function getWaypointByWing(id: WingId): JourneyWaypoint | undefined {
  return JOURNEY_WAYPOINTS.find((w) => w.id === id);
}
