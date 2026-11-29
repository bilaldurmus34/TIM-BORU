  private async loadAllyModel(): Promise<void> {
    for (const base of ['./models/', './models/glg/']) {
      try {
        const res = await SceneLoader.ImportMeshAsync('', base, 'characters_tactical_soldier_blockout.glb', this.scene);
        const model = res.meshes.at(0);
        if (!model) continue;
        model.parent = this.allyRoot;
        model.position = Vector3.Zero();
        model.rotationQuaternion = null;
        model.computeWorldMatrix(true);
        const b = model.getHierarchyBoundingVectors(true);
        const s = 1.8 / Math.max(0.1, b.max.y - b.min.y);
        model.scaling = new Vector3(s, s, s);
        res.meshes.forEach((m) => (m.isPickable = false));
        return;
      } catch {}
    }
  }
