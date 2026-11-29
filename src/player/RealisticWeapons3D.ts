import { Color3, MeshBuilder, PBRMaterial, Scene, TransformNode, Vector3 } from '@babylonjs/core';
import { AssetRegistry } from '../core/AssetRegistry';

export class RealisticWeapons3D {
  public readonly root: TransformNode;
  private readonly slots: TransformNode[] = [];
  private readonly registry: AssetRegistry;

  constructor(private readonly scene: Scene) {
    this.root = new TransformNode('detailedWeaponHolder', scene);
    this.registry = new AssetRegistry(scene);

    const fallbackMat = new PBRMaterial('wFallbackPBR', scene);
    fallbackMat.albedoColor = new Color3(0.1, 0.11, 0.12);
    fallbackMat.metallic = 0.85;
    fallbackMat.roughness = 0.3;

    const specs = [
      { file: 'weapons_mpt_76_rifle.glb', len: 0.86 },
      { file: 'weapons_mp5_smg.glb', len: 0.62 },
      { file: 'weapons_jng90_sniper_rifle.glb', len: 1.12 }
    ];

    specs.forEach((spec, idx) => {
      const slotNode = new TransformNode(`weaponSlot_${idx}`, scene);
      slotNode.parent = this.root;
      slotNode.setEnabled(idx === 0);
      this.slots.push(slotNode);

      // Yükleme tamamlanana kadar veya hata durumunda aktif kalan placeholder
      const placeholder = MeshBuilder.CreateBox(`wPlaceholder_${idx}`, { width: 0.05, height: 0.09, depth: spec.len }, scene);
      placeholder.parent = slotNode;
      placeholder.position.z = spec.len * 0.35;
      placeholder.material = fallbackMat;
      placeholder.isPickable = false;

      this.attachWeaponGlb(slotNode, placeholder, spec.file, spec.len);
    });
  }

  private async attachWeaponGlb(slotNode: TransformNode, placeholder: TransformNode, file: string, len: number): Promise<void> {
    const tpl = await this.registry.getTemplate(file, len, false);
    if (!tpl) return;

    const clone = tpl.root.clone(`vis_${file}`, slotNode);
    if (!clone) return;
    clone.setEnabled(true);
    clone.rotationQuaternion = null;
    clone.rotation.set(0, 0, 0);
    clone.position = new Vector3(0, 0, len * 0.3);
    clone.scaling = new Vector3(tpl.scaleFactor, tpl.scaleFactor, tpl.scaleFactor);
    clone.getChildMeshes().forEach((m) => {
      m.isVisible = true;
      m.isPickable = false;
    });
    placeholder.dispose();
  }

  public setActiveWeapon(idx: number): void {
    this.slots.forEach((s, i) => s.setEnabled(i === idx));
  }
}
