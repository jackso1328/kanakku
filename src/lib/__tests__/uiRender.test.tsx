import 'fake-indexeddb/auto';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import { App } from '../../App';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

describe('Kanakku Today dashboard & zero-typing UI render', () => {
  it('renders the Today dashboard in English by default, model status chip, 4 stat tiles, and zero typing inputs', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(<App />);
      await new Promise((r) => setTimeout(r, 120));
    });

    const html = container.innerHTML;
    expect(html).toContain('Kanakku');
    expect(html).toContain('Tap and speak');
    expect(html).toContain('Model not downloaded');
    expect(html).toContain('Total outstanding');
    expect(html).toContain('Customers owing');
    expect(html).toContain('Due today');
    expect(html).toContain('Collected this week');
    expect(html).toContain('Time saved');

    // Enforce hard rule: NO typing screen anywhere in the app
    expect(container.querySelectorAll('input, textarea').length).toBe(0);

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });
});
