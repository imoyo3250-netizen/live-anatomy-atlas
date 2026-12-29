// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SliceControls } from './SliceControls';
import type { SliceAxis, SliceState } from '../types/anatomy';

afterEach(cleanup);

const slice: SliceState = { axis: 'axial', position: 1.2, flipped: true, flat: false, thick: false, ct: false };

function open(props: { hasMri?: boolean; mriOnly?: SliceAxis; fitsBoth?: boolean }) {
  const onChange = vi.fn();
  render(<SliceControls slice={slice} extent={null} level={null} onChange={onChange} onFaceSlice={() => undefined} onClose={() => undefined} {...props} />);
  return onChange;
}

describe('scan buttons in the first slice box', () => {
  it('opens the MRI straight away, at the same place', () => {
    const onChange = open({ hasMri: true });
    fireEvent.click(screen.getByRole('button', { name: 'MRI' }));
    expect(onChange).toHaveBeenCalledWith({ ...slice, flat: true, flipped: false, ct: true, mri: true, bothScans: false });
  });

  it('opens the CT, not the MRI seen before', () => {
    const onChange = open({ hasMri: true });
    fireEvent.click(screen.getByRole('button', { name: 'CT' }));
    expect(onChange.mock.calls[0][0]).toMatchObject({ ct: true, mri: false });
  });

  it('turns to the only direction an MRI has', () => {
    const onChange = open({ hasMri: true, mriOnly: 'sagittal' });
    fireEvent.click(screen.getByRole('button', { name: 'MRI' }));
    expect(onChange.mock.calls[0][0]).toMatchObject({ mri: true, axis: 'sagittal', position: null });
  });

  it('opens both scans together, only where the window has room', () => {
    const onChange = open({ hasMri: true, fitsBoth: true, mriOnly: 'sagittal' });
    fireEvent.click(screen.getByRole('button', { name: 'CT + MRI' }));
    expect(onChange.mock.calls[0][0]).toMatchObject({ ct: true, mri: false, bothScans: true, axis: 'sagittal' });
    cleanup();
    open({ hasMri: true });
    expect(screen.queryByRole('button', { name: 'CT + MRI' })).toBeNull();
  });

  it('offers no MRI where the region has none', () => {
    open({ fitsBoth: true });
    expect(screen.queryByRole('button', { name: 'CT + MRI' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'MRI' })).toBeNull();
  });
});
