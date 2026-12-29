// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { CompareBar } from './CompareBar';
import type { SliceAxis, SliceState } from '../types/anatomy';

afterEach(cleanup);

const slice: SliceState = { axis: 'axial', position: 1.2, flipped: false, flat: true, thick: false, ct: true };

function open(props: { slice?: SliceState; hasMri?: boolean; showsMri?: boolean; fitsBoth?: boolean; showsBoth?: boolean; mriOnly?: SliceAxis }) {
  const onChange = vi.fn();
  render(
    <CompareBar slice={slice} extent={null} hasMri showsMri={false} fitsBoth showsBoth={false} pane="both" onChangePane={() => undefined} onChange={onChange} {...props} />
  );
  return onChange;
}
const button = (name: RegExp) => screen.getByRole('button', { name });

it('goes from one scan to both and back to either', () => {
  let onChange = open({});
  fireEvent.click(button(/^CT \+ MRI/));
  expect(onChange).toHaveBeenCalledWith({ ...slice, mri: false, bothScans: true });
  cleanup();
  onChange = open({ slice: { ...slice, bothScans: true }, showsBoth: true });
  expect(button(/^CT \+ MRI/).getAttribute('aria-pressed')).toBe('true');
  expect(button(/^CT$/).getAttribute('aria-pressed')).toBe('false');
  fireEvent.click(button(/^CT$/));
  fireEvent.click(button(/^MRI$/));
  expect(onChange.mock.calls.map(([next]) => [next.mri, next.bothScans])).toEqual([[false, false], [true, false]]);
});

it('keeps to the only direction the MRI has while both are shown', () => {
  open({ slice: { ...slice, axis: 'sagittal', bothScans: true }, showsBoth: true, mriOnly: 'sagittal' });
  expect((button(/Axial/) as HTMLButtonElement).disabled).toBe(true);
  expect((button(/Sagittal/) as HTMLButtonElement).disabled).toBe(false);
});

it('offers both only with an MRI and room for it', () => {
  open({ hasMri: false });
  expect(screen.queryByRole('button', { name: /CT \+ MRI/ })).toBeNull();
  cleanup();
  open({ fitsBoth: false });
  expect(screen.queryByRole('button', { name: /CT \+ MRI/ })).toBeNull();
});
