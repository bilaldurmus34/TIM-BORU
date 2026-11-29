import {
  AbstractMesh,
  Mesh,
  Scene,
  SceneLoader,
  TransformNode,
  Vector3
} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';

export interface CachedGlbTemplate {
  fileName: string;
  root: TransformNode;
  meshes: Mesh[];
  scaleFactor: number;
  groundOffsetY: number;
}

export class AssetRegistry {
  private readonly cache = new Map<string, CachedGlbTemplate>();
  private readonly pending = new Map<string, Promise<CachedGlbTemplate | null>>();

  constructor(private readonly scene: Scene) {}

  private resolveModelUrls(fileName: string): { rootUrl: string; cleanName: string }[] {
    const cleanName = fileName.replace(/^public\/models\//, '').replace(/^models\//, '');
    const baseDir = new URL('./', document.baseURI).href;
    return [
      { rootUrl: `${baseDir}models/`, cleanName },
      { rootUrl: `${baseDir}models/glg/`, cleanName }
    ];
  }

  public async getTemplate(
    fileName: string,
    targetMaxDimension: number,
    isZUp = true
  ): Promise<CachedGlbTemplate | null> {
    const cacheKey = `${fileName}_${targetMaxDimension}_${isZUp ? 1 : 0}`;
    const existing = this.cache.get(cacheKey);
    if (existing) return existing;

    const inflight = this.pending.get(cacheKey);
    if (inflight) return inflight;

    const task = this.loadAndNormalize(fileName, targetMaxDimension, isZUp, cacheKey);
    this.pending.set(cacheKey, task);
    const result = await task;
    this.pending.delete(cacheKey);
    return result;
  }

  private async loadAndNormalize(
    fileName: string,
    targetMaxDimension: number,
    isZUp: boolean,
    cacheKey: string
  ): Promise<CachedGlbTemplate | null> {
    const candidates = this.resolveModelUrls(fileName);

    for (const c of candidates) {
      try {
        const res = await SceneLoader.ImportMeshAsync('', c.rootUrl, c.cleanName, this.scene);
        const root = res.meshes.at(0);
        if (!root) continue;

        root.rotationQuaternion = null;
        if (isZUp) root.rotation.x = -Math.PI / 2;
        root.computeWorldMatrix(true);

        const bounds = root.getHierarchyBoundingVectors(true);
        const sizeX = Math.max(0.01, bounds.max.x - bounds.min.x);
        const sizeY = Math.max(0.01, bounds.max.y - bounds.min.y);
        const sizeZ = Math.max(0.01, bounds.max.z - bounds.min.z);
        const maxDim = Math.max(sizeX, sizeY, sizeZ);
        const scaleFactor = targetMaxDimension / maxDim;
        const groundOffsetY = -bounds.min.y * scaleFactor;

        const validMeshes = res.meshes.filter(
          (m): m is Mesh => m instanceof Mesh && m.getTotalVertices() > 0
        );
        validMeshes.forEach((m) => {
          m.isVisible = false;
          m.isPickable = false;
        });
        root.setEnabled(false);

        const tpl: CachedGlbTemplate = {
          fileName: c.cleanName,
          root,
          meshes: validMeshes,
          scaleFactor,
          groundOffsetY
        };
        this.cache.set(cacheKey, tpl);
        return tpl;
      } catch {
        // Sıradaki aday URL denenir; çökme engellenir
      }
    }

    return null;
  }

  public async spawnInstance(
    fileName: string,
    instancePrefix: string,
    position: Vector3,
    rotationY: number,
    targetMaxDimension: number,
    isZUp = true
  ): Promise<AbstractMesh[]> {
    const tpl = await this.getTemplate(fileName, targetMaxDimension, isZUp);
    if (!tpl) return [];

    const created: AbstractMesh[] = [];
    tpl.meshes.forEach((tm, idx) => {
      const inst = tm.createInstance(`${instancePrefix}_${idx}`);
      inst.position.set(position.x, position.y + tpl.groundOffsetY, position.z);
      inst.rotation.x = isZUp ? -Math.PI / 2 : 0;
      if (isZUp) inst.rotation.z = rotationY;
      else inst.rotation.y = rotationY;
      inst.scaling.set(tpl.scaleFactor, tpl.scaleFactor, tpl.scaleFactor);
      inst.isPickable = false;
      inst.freezeWorldMatrix();
      created.push(inst);
    });
    return created;
  }
  public getAuditSummary(): { loaded: number; failed: number } {
    const loaded = this.cache.size;
    return { loaded, failed: Math.max(0, 50 - loaded) };
  }

  public disposeAll(): void {
    for (const tpl of this.cache.values()) {
      tpl.meshes.forEach((m) => m.dispose());
      tpl.root.dispose();
    }
    this.cache.clear();
    this.pending.clear();
  }
}
