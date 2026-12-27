// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useMusclesInKneeSlice, useRegionView } from './useRegionView';

const start = (...args: Parameters<typeof useRegionView>) => {
  const { result } = renderHook(() => useRegionView(...args));
  return {
    view: () => result.current,
    muscles: () => result.current.visibleLayers.muscles,
    open: (r: Parameters<typeof result.current.openRegion>[0]) => act(() => result.current.openRegion(r)),
    move: (r: Parameters<typeof result.current.moveToScope>[0]) => act(() => result.current.moveToScope(r)),
    toggleMuscles: () =>
      act(() => result.current.setVisibleLayers((p) => ({ ...p, muscles: !p.muscles }))),
    reset: () => act(() => result.current.resetLayers()),
  };
};

describe('muscles in the Knee view', () => {
  it('are hidden on opening Knee and come back from the region menu', () => {
    const v = start('whole-body');
    v.open('left-knee');
    expect(v.muscles()).toBe(false);
    v.open('thorax');
    expect(v.muscles()).toBe(true);
  });

  it('come back when search, the nerve map or the quiz moves out of Knee', () => {
    const v = start('whole-body');
    v.open('left-knee');
    v.move('head-neck');
    expect(v.view().scope).toBe('head-neck');
    expect(v.muscles()).toBe(true);
  });

  it('come back after a shared link that opens on Knee', () => {
    const v = start('left-knee');
    expect(v.muscles()).toBe(false);
    v.move('lower-limbs');
    expect(v.muscles()).toBe(true);
  });

  it('stay hidden while switching knees, then come back', () => {
    const v = start('whole-body');
    v.open('left-knee');
    v.open('right-knee');
    v.move('both-knees');
    expect(v.muscles()).toBe(false);
    v.open('left-foot');
    expect(v.muscles()).toBe(true);
  });

  it('stay off afterwards if the user had already turned them off', () => {
    const v = start('whole-body');
    v.toggleMuscles();
    v.open('left-knee');
    v.open('thorax');
    expect(v.muscles()).toBe(false);
  });

  it('come back on leaving even after Reset in Knee', () => {
    const v = start('whole-body');
    v.toggleMuscles();
    v.open('left-knee');
    v.reset();
    expect(v.muscles()).toBe(false);
    v.move('thorax');
    expect(v.muscles()).toBe(true);
  });

  it('are left alone when moving between other regions', () => {
    const v = start('thorax');
    v.toggleMuscles();
    v.open('head-neck');
    v.move('upper-limb');
    expect(v.muscles()).toBe(false);
  });

  it('keep the layers named in a shared link', () => {
    const all = start('whole-body').view().visibleLayers;
    expect(start('left-knee', all).muscles()).toBe(true);
  });
});

describe('muscles in a slice through the knee', () => {
  const start = () => {
    const { result, rerender } = renderHook(
      ({ isSliced }) => {
        const view = useRegionView('whole-body');
        useMusclesInKneeSlice(isSliced, view);
        return view;
      },
      { initialProps: { isSliced: false } }
    );
    return {
      muscles: () => result.current.visibleLayers.muscles,
      slice: (isSliced: boolean) => rerender({ isSliced }),
      open: (r: Parameters<typeof result.current.openRegion>[0]) => act(() => result.current.openRegion(r)),
    };
  };

  it('show while it is open and hide again in 3D', () => {
    const v = start();
    v.open('left-knee');
    expect(v.muscles()).toBe(false);
    v.slice(true);
    expect(v.muscles()).toBe(true);
    v.slice(false);
    expect(v.muscles()).toBe(false);
  });

  it('show when the knee is opened with a slice already on, and stay on after leaving it', () => {
    const v = start();
    v.slice(true);
    v.open('left-knee');
    expect(v.muscles()).toBe(true);
    v.open('thorax');
    expect(v.muscles()).toBe(true);
  });
});
