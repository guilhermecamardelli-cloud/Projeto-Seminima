import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { APP_NAME } from '../config/app.ts';
import { loadInstruments } from '../lessons/instruments.ts';
import { App } from './app.tsx';

describe('App', () => {
  it('shows the app name as the main heading', () => {
    render(<App instruments={loadInstruments()} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(APP_NAME);
  });

  it('shows the tagline from the strings file', () => {
    render(<App instruments={loadInstruments()} />);
    expect(
      screen.getByText('Teoria musical aplicada ao braço do instrumento.'),
    ).toBeInTheDocument();
  });

  it('opens on the guitar', () => {
    render(<App instruments={loadInstruments()} />);
    expect(screen.getByRole('table', { name: /Guitarra/ })).toBeInTheDocument();
  });
});
