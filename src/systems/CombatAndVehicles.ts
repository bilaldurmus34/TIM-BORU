import { Color3, Mesh, MeshBuilder, Ray, Scene, StandardMaterial, UniversalCamera, Vector3 } from '@babylonjs/core';
import { MarmaraWorld } from '../world/MarmaraWorld';

export interface WeaponDef {
  id: string;
  name: string;
  damage: number;
  fireRateMs: number;
  magSize: number;
  recoil: number;
}

export const ARSENAL: WeaponDef[] = [
  { id: 'mpt76', name: 'MPT-76', damage: 34, fireRateMs: 115, magSize: 20, recoil: 0.018 },
  { id: 'mp5', name: 'MP5 SMG', damage: 22, fireRateMs: 75, magSize: 30, recoil: 0.011 },
  { id: 'bora12', name: 'JNG-90 Bora', damage: 95, fireRateMs: 1100, magSize: 5, recoil: 0.055 }
];

export interface VehicleEntity {
  name: string;
  isBoat: boolean;
  mesh: Mesh;
  speed: number;
  maxSpeed: number;
  fuel: number;
}

export class CombatAndVehicles {
  public weaponIndex = 0;
  public ammoInMag = 20;
  public reserveAmmo = 120;
  public isReloading = false;
  private lastFireTime = 0;

  public health = 100;
  public armor = 50;
  public kills = 0;
  public alivePlayers = 18;
  public zoneRadius = 2200;
  public matchSeconds = 0;

  public vehicles: VehicleEntity[] = [];
  public mountedVehicle: VehicleEntity | null = null;

  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.spawnVehicles();
  }

  public getCurrentWeapon(): WeaponDef {
    return ARSENAL.at(this.weaponIndex)!;
  }

  public switchWeapon(): void {
    if (this.isReloading) return;
    this.weaponIndex = (this.weaponIndex + 1) % ARSENAL.length;
    this.ammoInMag = this.getCurrentWeapon().magSize;
  }

  public tryFire(
    camera: UniversalCamera,
    onRecoil: (p: number, y: number) => void,
    onHitMesh?: (meshName: string, damage: number) => void
  ): boolean {
    const now = performance.now();
    const w = this.getCurrentWeapon();
    if (this.isReloading || this.ammoInMag <= 0 || now - this.lastFireTime < w.fireRateMs) return false;

    this.lastFireTime = now;
    this.ammoInMag--;
    onRecoil(w.recoil, (Math.random() - 0.5) * w.recoil * 0.7);

    const origin = camera.globalPosition.clone();
    const dir = camera.getDirection(Vector3.Forward());
    const ray = new Ray(origin, dir, 600);
    const hit = this.scene.pickWithRay(ray, (m) => m.isPickable);
    const endPoint = hit?.pickedPoint ?? origin.add(dir.scale(120));

    if (hit?.pickedMesh && onHitMesh) {
      onHitMesh(hit.pickedMesh.name, w.damage);
    }

    const tracer = MeshBuilder.CreateLines('tracer', { points: [origin.add(new Vector3(0, -0.15, 0)), endPoint] }, this.scene);
    tracer.color = new Color3(1, 0.85, 0.25);
    setTimeout(() => tracer.dispose(), 45);
    return true;
  }

  public reload(): void {
    const w = this.getCurrentWeapon();
    if (this.isReloading || this.ammoInMag >= w.magSize || this.reserveAmmo <= 0) return;
    this.isReloading = true;
    setTimeout(() => {
      const need = w.magSize - this.ammoInMag;
      const take = Math.min(need, this.reserveAmmo);
      this.ammoInMag += take;
      this.reserveAmmo -= take;
      this.isReloading = false;
    }, 1500);
  }

  private spawnVehicles(): void {
    const specs = [
      { name: 'Taktik Askerî Jip', x: -1585, z: -175, isBoat: false, maxSpeed: 32, color: new Color3(0.25, 0.3, 0.2) },
      { name: 'Sahil Güvenlik Teknesi', x: -1665, z: -160, isBoat: true, maxSpeed: 28, color: new Color3(0.12, 0.22, 0.36) }
    ];

    specs.forEach((s, idx) => {
      const mesh = MeshBuilder.CreateBox(`veh_${idx}`, { width: 2.2, height: s.isBoat ? 1.0 : 1.5, depth: 4.5 }, this.scene);
      const mat = new StandardMaterial(`vehMat_${idx}`, this.scene);
      mat.diffuseColor = s.color;
      mesh.material = mat;
      const y = s.isBoat ? -0.4 : Math.max(0.75, this.world.getHeightAt(s.x, s.z) + 0.75);
      mesh.position.set(s.x, y, s.z);
      this.vehicles.push({ name: s.name, isBoat: s.isBoat, mesh, speed: 0, maxSpeed: s.maxSpeed, fuel: 100 });
    });
  }

  public updateMatchAndVehicles(dt: number, playerPos: Vector3, throttle: number, steer: number): void {
    this.matchSeconds += dt;
    if (this.zoneRadius > 140) this.zoneRadius -= dt * 3.5;

    const distFromCenter = Math.hypot(playerPos.x + 200, playerPos.z);
    if (distFromCenter > this.zoneRadius) {
      this.health = Math.max(0, this.health - dt * 4);
    }

    const v = this.mountedVehicle;
    if (!v || v.fuel <= 0) return;

    v.speed += (throttle * v.maxSpeed - v.speed) * Math.min(1, dt * 2.5);
    v.fuel = Math.max(0, v.fuel - Math.abs(throttle) * dt * 0.35);
    v.mesh.rotation.y += steer * dt * 1.8 * (v.speed >= 0 ? 1 : -1);

    const forward = new Vector3(Math.sin(v.mesh.rotation.y), 0, Math.cos(v.mesh.rotation.y));
    v.mesh.position.addInPlace(forward.scale(v.speed * dt));

    const ground = this.world.getHeightAt(v.mesh.position.x, v.mesh.position.z);
    if (v.isBoat && ground > -0.1) v.speed *= 0.2;
    v.mesh.position.y = v.isBoat ? -0.4 : Math.max(0.75, ground + 0.75);
  }
}
