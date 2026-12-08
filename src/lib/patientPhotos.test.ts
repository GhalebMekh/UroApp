import { describe, expect, it } from 'vitest';
import { sortPhotos, type PhotoMeta } from './patientPhotos';

describe('sortPhotos', () => {
  it('puts the newest photo first', () => {
    const a: PhotoMeta = { id: 'a', owner: 'ward:1', takenAt: '2026-11-25T08:00:00.000Z' };
    const b: PhotoMeta = { id: 'b', owner: 'ward:1', takenAt: '2026-11-26T08:00:00.000Z' };
    expect(sortPhotos([a, b]).map((p) => p.id)).toEqual(['b', 'a']);
  });
});
