import 'fake-indexeddb/auto';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import { App } from '../../App';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

describe('Kanakku Today dashboard & dual-language Settings render', () => {
  it('renders clean English dashboard by default with zero Tamil script on Today and zero typing inputs', async () => {
    window.location.hash = '#/';
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(<App />);
      await new Promise((r) => setTimeout(r, 150));
    });

    const text = container.textContent || '';
    expect(text).toContain('Kanakku');
    expect(text).toContain('Tap and speak');
    expect(text).toContain('Model not downloaded');
    expect(text).toContain('Total outstanding');
    expect(text).toContain('Customers owing');
    expect(text).toContain('Due today');
    expect(text).toContain('Collected this week');
    expect(text).toContain('Time saved');
    // Verify zero Tamil Unicode characters appear in default English Today view
    expect(/[\u0B80-\u0BFF]/.test(text)).toBe(false);
    expect(container.querySelectorAll('input, textarea').length).toBe(0);

    await act(async () => {
      window.location.hash = '#/settings';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
      await new Promise((r) => setTimeout(r, 100));
    });

    const settingsText = container.textContent || '';
    expect(settingsText).toContain('Display Text Language');
    expect(settingsText).toContain('Agent Response & Voice Language');
    expect(settingsText).toContain('English (Default)');
    expect(settingsText).toContain('Tamil');
    expect(settingsText).toContain('Hindi');
    expect(container.querySelectorAll('input, textarea').length).toBe(0);

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });
});
