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
 * Coordinates frame the 38.8m Asymmetric Twin-Wing 4-Floor Headquarters centered at (0, 0, 0).
 */
export const JOURNEY_WAYPOINTS: JourneyWaypoint[] = [
  {
    id: 'arrival',
    scrollTarget: 0.0,
    position: new THREE.Vector3(24.0, 8.2, 36.5),
    lookAt: new THREE.Vector3(-2.5, 8.6, 2.0),
    fov: 42,
  },
  {
    id: 'north',
    scrollTarget: 0.27,
    position: new THREE.Vector3(-2.0, 7.6, 34.5),
    lookAt: new THREE.Vector3(-2.5, 8.2, 4.5),
    fov: 42,
  },
  {
    id: 'east',
    scrollTarget: 0.43,
    position: new THREE.Vector3(38.0, 8.4, 2.0),
    lookAt: new THREE.Vector3(10.0, 7.8, 0.0),
    fov: 42,
  },
  {
    id: 'south',
    scrollTarget: 0.58,
    position: new THREE.Vector3(0.0, 9.2, -35.0),
    lookAt: new THREE.Vector3(0.0, 8.2, -4.0),
    fov: 42,
  },
  {
    id: 'west',
    scrollTarget: 0.72,
    position: new THREE.Vector3(-39.5, 9.6, 3.0),
    lookAt: new THREE.Vector3(-12.0, 9.0, 1.5),
    fov: 42,
  },
  {
    id: 'rooftop',
    scrollTarget: 0.94,
    position: new THREE.Vector3(29.0, 26.5, 27.0),
    lookAt: new THREE.Vector3(-2.0, 13.8, 1.5),
    fov: 44,
  },
];

/**
 * Smooth perimeter-and-ascent Catmull-Rom control points sweeping around the wider
 * Twin-Wing footprint and 4.6m cantilevered North-West volume without clipping.
 */
export const CAMERA_RAIL_POINTS: THREE.Vector3[] = [
  new THREE.Vector3(24.0, 8.2, 36.5), // 0.00 Arrival Plaza (front-right 3/4 hero)
  new THREE.Vector3(11.0, 6.8, 32.0), // Approach recessed Triple-Height Atrium
  new THREE.Vector3(-2.0, 7.6, 34.5), // North Wing (Cantilever + Atrium + East Fins)
  new THREE.Vector3(26.5, 8.2, 26.5), // NE corner sweep
  new THREE.Vector3(38.0, 8.4, 2.0),  // East Wing (Topos AI + Bronze Fins + Stepped Terrace)
  new THREE.Vector3(28.5, 8.8, -26.5), // SE corner sweep
  new THREE.Vector3(0.0, 9.2, -35.0), // South Wing (CampusIQ + South Atrium Glass)
  new THREE.Vector3(-29.5, 9.2, -26.0), // SW corner sweep
  new THREE.Vector3(-39.5, 9.6, 3.0), // West Wing (KoshPramaan Cantilever + Brise-Soleil)
  new THREE.Vector3(-18.0, 22.0, 24.5), // Rooftop ascent arc over cantilever
  new THREE.Vector3(29.0, 26.5, 27.0), // Rooftop Observatory & East Stepped Terrace
];

export const LOOK_RAIL_POINTS: THREE.Vector3[] = [
  new THREE.Vector3(-2.5, 8.6, 2.0), // Arrival framing
  new THREE.Vector3(0.5, 7.2, 2.5),  // Atrium & Sky-Bridge
  new THREE.Vector3(-2.5, 8.2, 4.5), // North Wing
  new THREE.Vector3(4.0, 8.0, 2.0),  // NE corner
  new THREE.Vector3(10.0, 7.8, 0.0), // East Wing
  new THREE.Vector3(4.0, 8.0, -3.0), // SE corner
  new THREE.Vector3(0.0, 8.2, -4.0), // South Wing
  new THREE.Vector3(-5.0, 8.4, -2.0), // SW corner
  new THREE.Vector3(-12.0, 9.0, 1.5), // West Wing
  new THREE.Vector3(-3.0, 13.5, 1.5), // Ascent
  new THREE.Vector3(-2.0, 13.8, 1.5), // Rooftop Crown & Terrace
];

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
