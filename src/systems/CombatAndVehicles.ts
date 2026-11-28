import { Color3, Mesh, MeshBuilder, PBRMaterial, Ray, Scene, StandardMaterial, UniversalCamera, Vector3 } from '@babylonjs/core';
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
    this.spawnDetailedVehicles();
  }

  public getCurrentWeapon(): WeaponDef {
    return ARSENAL.at(this.weaponIndex)!;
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

  private spawnDetailedVehicles(): void {
    const bodyMat = new PBRMaterial('jeepBodyPBR', this.scene);
    bodyMat.albedoColor = new Color3(0.22, 0.28, 0.18);
    bodyMat.roughness = 0.6;
    bodyMat.metallic = 0.3;

    const wheelMat = new PBRMaterial('wheelPBR', this.scene);
    wheelMat.albedoColor = new Color3(0.08, 0.08, 0.09);
    wheelMat.roughness = 0.85;

    const lightMat = new StandardMaterial('headlightMat', this.scene);
    lightMat.emissiveColor = new Color3(1, 0.95, 0.75);

    // 4 Tekerlekli, Kabinli ve Farlı Taktik Askerî Jip
    const jx = -1582;
    const jz = -175;
    const jy = Math.max(0.75, this.world.getHeightAt(jx, jz) + 0.75);
    const chassis = MeshBuilder.CreateBox('veh_jeep', { width: 2.1, height: 0.85, depth: 4.4 }, this.scene);
    chassis.position.set(jx, jy, jz);
    chassis.material = bodyMat;

    const cabin = MeshBuilder.CreateBox('jeepCabin', { width: 1.9, height: 0.75, depth: 2.3 }, this.scene);
    cabin.parent = chassis;
    cabin.position.set(0, 0.75, -0.35);
    cabin.material = bodyMat;

    const wheelOffsets = [
      new Vector3(-1.05, -0.25, 1.35),
      new Vector3(1.05, -0.25, 1.35),
      new Vector3(-1.05, -0.25, -1.35),
      new Vector3(1.05, -0.25, -1.35)
    ];
    wheelOffsets.forEach((wo, wIdx) => {
      const wheel = MeshBuilder.CreateCylinder(`wheel_${wIdx}`, { diameter: 0.85, height: 0.32, tessellation: 14 }, this.scene);
      wheel.rotation.z = Math.PI / 2;
      wheel.parent = chassis;
      wheel.position.copyFrom(wo);
      wheel.material = wheelMat;
    });

    [-0.7, 0.7].forEach((hx, hIdx) => {
      const hl = MeshBuilder.CreateSphere(`hl_${hIdx}`, { diameter: 0.26 }, this.scene);
      hl.parent = chassis;
      hl.position.set(hx, 0.1, 2.2);
      hl.material = lightMat;
    });

    this.vehicles.push({ name: 'Taktik Askerî Jip', isBoat: false, mesh: chassis, speed: 0, maxSpeed: 34, fuel: 100 });

    // Sahil Güvenlik Teknesi
    const boatMat = new PBRMaterial('boatPBR', this.scene);
    boatMat.albedoColor = new Color3(0.12, 0.22, 0.36);
    boatMat.roughness = 0.4;
    const boat = MeshBuilder.CreateBox('veh_boat', { width: 2.4, height: 1.0, depth: 5.2 }, this.scene);
    boat.position.set(-1665, -0.4, -160);
    boat.material = boatMat;
    this.vehicles.push({ name: 'Sahil Güvenlik Botu', isBoat: true, mesh: boat, speed: 0, maxSpeed: 28, fuel: 100 });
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
