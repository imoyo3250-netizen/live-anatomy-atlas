// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { CollapseButton } from './CollapseButton';

afterEach(cleanup);

it.each([
  ['left', true, 'Hide', 'left'],
  ['left', false, 'Show', 'right'],
  ['right', true, 'Hide', 'right'],
  ['right', false, 'Show', 'left'],
] as const)('on the %s, open %s: says %s and points %s', (side, open, verb, way) => {
  const onToggle = vi.fn();
  render(<CollapseButton side={side} open={open} panel="layers" onToggle={onToggle} />);
  const button = screen.getByRole('button', { name: `${verb} layers panel` });
  expect(button.querySelector(`.lucide-chevrons-${way}`)).toBeTruthy();
  fireEvent.click(button);
  expect(onToggle).toHaveBeenCalledOnce();
});
