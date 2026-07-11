import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('App', () => {
  it('exposes an operable council and keeps hostile input as text', async () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /Ghost Ledger Council/i })).toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText('傷にする入力'));
    await userEvent.type(screen.getByLabelText('傷にする入力'), '<img onerror=alert(1)>');
    await userEvent.click(screen.getByRole('button', { name: /縫/ }));
    expect(screen.getAllByText(/‹img onerror/).length).toBeGreaterThan(0);
    expect(document.querySelectorAll('img')).toHaveLength(0);
    expect(window.__GHOST_LEDGER__?.summary().lastWeirdInput).toContain('‹img');
  });
});
