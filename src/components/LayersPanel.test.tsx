// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LAYER_META, LayersPanel, type LayersPanelProps } from './LayersPanel';
import { PhoneLayersPanel } from './PhoneLayersPanel';
import { UndoReset, type UndoResetProps } from './UndoReset';

afterEach(cleanup);

const all = <T,>(value: T) => Object.fromEntries(LAYER_META.map(({ id }) => [id, value])) as Record<string, T>;
const none = () => undefined;

function Harness({ phone }: { phone: boolean }) {
  const [visible, setVisible] = useState(all(true));
  const props = {
    scope: 'thorax', visibleLayers: visible, layerOpacity: all(1), showAttachments: false, sliceOn: false,
    sliceAvailable: true,
    onToggleLayer: (l: string) => setVisible((v) => ({ ...v, [l]: !v[l] })),
    onShowAllLayers: (on: boolean) => setVisible(all(on)),
    onChangeScope: none, onChangeOpacity: none, onToggleAttachments: none, onToggleSlice: none,
    onSwitchBody: none,
  } as unknown as LayersPanelProps;
  return (
    <>
      <output>{Object.values(visible).filter(Boolean).length}</output>
      {phone ? <PhoneLayersPanel {...props} onSelectStructure={none} onBrowseAll={none} /> : <LayersPanel {...props} onOpenCredits={none} />}
    </>
  );
}

describe.each([false, true])('all layers button (phone: %s)', (phone) => {
  it('hides every layer, lets one back on, hides that, then shows every layer', () => {
    render(<Harness phone={phone} />);
    const shown = () => Number(document.querySelector('output')!.textContent);
    const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
    press('Hide all layers');
    expect(shown()).toBe(0);
    press(phone ? 'Bones' : 'Show Bones');
    expect(shown()).toBe(1);
    press('Hide all layers');
    expect(shown()).toBe(0);
    press('Show all layers');
    expect(shown()).toBe(LAYER_META.length);
  });
});

describe.each(['pad', 'row', 'icons'] as const)('Undo and Reset over the 3D view (%s)', (shape) => {
  const show = (props: Partial<UndoResetProps>) => {
    const pressed: string[] = [];
    render(
      <UndoReset shape={shape} hiddenCount={0} isolated={false} canUndo={false} {...props} onUndo={() => pressed.push('undo')} onResetAll={() => pressed.push('reset')} />
    );
    screen.getAllByRole('button').forEach((b) => fireEvent.click(b));
    return pressed;
  };

  it('offers Undo only when something can be undone, and marks Reset when parts are hidden', () => {
    expect(show({})).toEqual(['reset']);
    cleanup();
    expect(show({ canUndo: true, hiddenCount: 1 })).toEqual(['undo', 'reset']);
    const reset = screen.getByRole('button', { name: 'Reset view' });
    expect(shape === 'icons' ? reset.querySelector('span') : reset.textContent === 'Reset *').toBeTruthy();
  });
});

describe('fading a layer', () => {
  it('shows the percentage in place of the eye until the slider is let go', () => {
    render(<Harness phone={false} />);
    const slider = screen.getByRole('slider', { name: 'Muscles opacity' });
    fireEvent.change(slider, { target: { value: '45' } });
    expect(screen.queryByRole('button', { name: 'Hide Muscles' })).toBeNull();
    fireEvent.pointerUp(slider);
    expect(screen.getByRole('button', { name: 'Hide Muscles' })).toBeTruthy();
  });
});
