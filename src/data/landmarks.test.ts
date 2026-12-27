import { describe, expect, it } from 'vitest';
import { getLandmarks, isKeyLandmark, MISPLACED, PIN_SETS, pinnedBone, bareBone } from './landmarks';
import data from './generated/landmarks.json';
import male from './generated/attachments-male.json';
import female from './generated/attachments-female.json';
import { getMatchingAttachmentBases, getMeshInfo } from '../lib/anatomyGraph';
import { buildLandmarkQuestions } from '../lib/landmarkQuestions';

describe('landmarks', () => {
  it('sit on bones the atlas has', () => {
    for (const bone of new Set(data.items.map((i) => i.bone))) expect(getMeshInfo(bone), bone).toBeTruthy();
  });

  it('are found on the bone for every name in a set of pins', () => {
    for (const { bone, names } of PIN_SETS) {
      const here = getLandmarks(pinnedBone(bone), true).map((l) => l.name);
      expect(names.filter((n) => !here.includes(n)), bone).toEqual([]);
      expect(names.length, bone).toBeGreaterThanOrEqual(4);
    }
  });

  it('are on the female body too for every pin', () => {
    const hers = new Set(data.items.filter((i) => 'female' in i).map((i) => `${i.bone}|${i.name}`));
    for (const { bone, names } of PIN_SETS) {
      for (const name of names) expect(hers.has(`${pinnedBone(bone)}|${name}`), `${bone}: ${name}`).toBe(true);
    }
  });

  it('leave out the misplaced ones', () => {
    for (const key of MISPLACED) {
      const [bone, name] = key.split('|');
      expect(data.items.some((i) => bareBone(i.bone) === bone && i.name === name), key).toBe(true);
      expect(getLandmarks(pinnedBone(bone), true).map((l) => l.name)).not.toContain(name);
    }
  });

  it('are on the right bone too for every pin', () => {
    for (const { bone, names } of PIN_SETS) {
      const left = pinnedBone(bone);
      if (!left.endsWith('.l')) continue;
      const here = getLandmarks(left.replace(/l$/, 'r'), true).map((l) => l.name);
      expect(names.filter((n) => !here.includes(n)), bone).toEqual([]);
    }
  });

  it('show a readable number at first', () => {
    for (const bone of new Set(data.items.map((i) => i.bone))) {
      const key = getLandmarks(bone, true).filter(isKeyLandmark);
      expect(key.length, bone).toBeGreaterThan(0);
      expect(key.length, bone).toBeLessThanOrEqual(26);
    }
  });
});

describe('landmark questions', () => {
  const questions = buildLandmarkQuestions();

  it('ask about every pin once, and the right pin is the one named', () => {
    expect(questions).toHaveLength(PIN_SETS.flatMap((s) => s.names).length);
    for (const q of questions) {
      const right = q.choices!.findIndex((c) => c.correct);
      expect(q.prompt.toLowerCase()).toContain(q.pins!.names[right].toLowerCase());
      expect(q.explanation).toContain(`Pin ${right + 1} `);
      expect(new Set(q.pins!.names).size).toBe(q.choices!.length);
      expect(getMeshInfo(q.pins!.bone)).toBeTruthy();
    }
  });

  it('do not always have the same pin right', () => {
    for (const { bone, names } of PIN_SETS) {
      const mine = questions.filter((q) => bareBone(q.pins!.bone) === bone && names.every((n) => q.pins!.names.includes(n)));
      const right = new Set(mine.map((q) => q.choices!.findIndex((c) => c.correct)));
      expect(right.size, bone).toBeGreaterThan(1);
    }
  });
});

describe('attachments', () => {
  it('are on bones the atlas has, on both bodies', () => {
    for (const { items } of [male, female]) {
      expect(items.length).toBeGreaterThan(600);
      for (const i of items) expect(getMeshInfo(i.boneParent), i.boneParent).toBeTruthy();
    }
  });

  it('go to the muscle they are named after and not to one with a similar name', () => {
    const names = (id: string) => [...getMatchingAttachmentBases(id)].join();
    expect(names('brachialis')).not.toMatch(/coraco/i);
    expect(names('extensor-digitorum')).not.toMatch(/longus|brevis/i);
    expect(names('soleus')).toMatch(/triceps surae/i);
    expect(names('iliopsoas')).toMatch(/iliopsoas/i);
    expect(names('flexor-carpi-radialis')).toMatch(/common flexor/i);
    expect(names('extensor-digiti-minimi')).toMatch(/common extensor/i);
  });
});
