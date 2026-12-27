// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LAYER_META, LayersPanel, type LayersPanelProps } from './LayersPanel';
import { PhoneLayersPanel } from './PhoneLayersPanel';

afterEach(cleanup);

const all = <T,>(value: T) => Object.fromEntries(LAYER_META.map(({ id }) => [id, value])) as Record<string, T>;
const none = () => undefined;

function Harness({ phone }: { phone: boolean }) {
  const [visible, setVisible] = useState(all(true));
  const props = {
    scope: 'thorax', visibleLayers: visible, layerOpacity: all(1), showAttachments: false, sliceOn: false,
    sliceAvailable: true, hiddenCount: 0, isolated: false, canUndo: false,
    onToggleLayer: (l: string) => setVisible((v) => ({ ...v, [l]: !v[l] })),
    onShowAllLayers: (on: boolean) => setVisible(all(on)),
    onChangeScope: none, onChangeOpacity: none, onToggleAttachments: none, onToggleSlice: none,
    onUndo: none, onResetAll: none, onSwitchBody: none,
  } as unknown as LayersPanelProps;
  return (
    <>
      <output>{Object.values(visible).filter(Boolean).length}</output>
      {phone ? <PhoneLayersPanel {...props} onSelectStructure={none} onBrowseAll={none} /> : <LayersPanel {...props} />}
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
