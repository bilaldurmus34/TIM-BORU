import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial, Vector3 } from '@babylonjs/core';

export interface RemotePlayerData {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
}

export class MultiplayerSync {
  private ws: WebSocket | null = null;
  private remoteMeshes = new Map<string, Mesh>();
  private myId = '';
  public connected = false;
  public aliveCount = 1;

  constructor(private readonly scene: Scene) {}

  public connect(url: string, onSelfDamaged: (hp: number) => void): void {
    if (!url) return;
    try {
      this.ws = new WebSocket(url);
      this.ws.onopen = () => { this.connected = true; };
      this.ws.onclose = () => {
        this.connected = false;
        this.clearAllRemotes();
      };
      this.ws.onmessage = (ev) => {
        const msg = JSON.parse(ev.data as string);
        if (msg.type === 'welcome') this.myId = msg.id;
        if (msg.type === 'world_state') {
          this.aliveCount = Math.max(1, msg.alive);
          this.syncPlayers(msg.players as RemotePlayerData[], onSelfDamaged);
        }
      };
    } catch (_) {
      this.connected = false;
    }
  }

  private syncPlayers(list: RemotePlayerData[], onSelfDamaged: (hp: number) => void): void {
    const seen = new Set<string>();
    for (const p of list) {
      if (p.id === this.myId) {
        onSelfDamaged(p.hp);
        continue;
      }
      seen.add(p.id);
      let mesh = this.remoteMeshes.get(p.id);
      if (!mesh) {
        mesh = MeshBuilder.CreateCapsule(`remote_${p.id}`, { height: 1.8, radius: 0.36 }, this.scene);
        const mat = new StandardMaterial(`rMat_${p.id}`, this.scene);
        mat.diffuseColor = new Color3(0.75, 0.22, 0.22);
        mesh.material = mat;
        mesh.isPickable = true;
        this.remoteMeshes.set(p.id, mesh);
      }
      mesh.position.set(p.x, p.y + 0.9, p.z);
      mesh.rotation.y = p.yaw;
      mesh.isVisible = p.hp > 0;
    }

    for (const [id, mesh] of this.remoteMeshes.entries()) {
      if (!seen.has(id)) {
        mesh.dispose();
        this.remoteMeshes.delete(id);
      }
    }
  }

  public sendMove(pos: Vector3, yaw: number): void {
    if (this.connected && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'move', x: pos.x, y: pos.y, z: pos.z, yaw }));
    }
  }

  public sendHit(targetMeshName: string, damage: number): void {
    if (!targetMeshName.startsWith('remote_')) return;
    const targetId = targetMeshName.replace('remote_', '');
    if (this.connected && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'hit', targetId, damage }));
    }
  }

  private clearAllRemotes(): void {
    for (const m of this.remoteMeshes.values()) m.dispose();
    this.remoteMeshes.clear();
  }
}
