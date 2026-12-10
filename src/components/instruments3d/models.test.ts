import { describe, expect, it } from 'vitest';
import { Box3, Mesh, Vector3 } from 'three';
import { INSTRUMENTS } from '@/data/instruments';
import { MODELS, type ModelId } from './models';

describe('3D instrument models', () => {
  it('every instrument model points at a real model', () => {
    for (const i of INSTRUMENTS) {
      if (i.model) expect(MODELS[i.model], i.id).toBeDefined();
      for (const m of i.moreModels ?? []) expect(MODELS[m.model], i.id).toBeDefined();
    }
  });

  it('every model is used by at least one card', () => {
    const used = new Set(INSTRUMENTS.flatMap((i) => [i.model, ...(i.moreModels ?? []).map((m) => m.model)]));
    for (const id of Object.keys(MODELS) as ModelId[]) expect(used.has(id), id).toBe(true);
  });

  it.each(Object.keys(MODELS) as ModelId[])('%s builds, and every listed part is tappable', (id) => {
    const def = MODELS[id];
    const group = def.build();
    const tapped = new Set<string>();
    group.traverse((o) => {
      if (o instanceof Mesh) {
        expect(o.userData.part, `${id}: a mesh with no part`).toBeTruthy();
        tapped.add(o.userData.part as string);
      }
    });
    expect([...tapped].sort()).toEqual(def.parts.map((p) => p.id).sort());
    expect(new Set(def.parts.map((p) => p.id)).size).toBe(def.parts.length);

    // Every part keeps at least one mesh its arrow can land on.
    const anchorable = new Set<string>();
    group.traverse((o) => {
      if (o instanceof Mesh && !o.userData.noAnchor) anchorable.add(o.userData.part as string);
    });
    expect([...anchorable].sort(), `${id}: a part with nothing to point at`).toEqual([...tapped].sort());

    const size = new Box3().setFromObject(group).getSize(new Vector3());
    expect(Number.isFinite(size.x) && size.x > 0).toBe(true);
  });

  it('keeps part notes free of em dashes', () => {
    for (const def of Object.values(MODELS)) {
      for (const p of def.parts) expect(`${p.label} ${p.note ?? ''}`).not.toMatch(/—/);
    }
  });
});
