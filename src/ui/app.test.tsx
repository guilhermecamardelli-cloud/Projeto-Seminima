import { fireEvent, render, screen } from '@testing-library/react';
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

  it('starts in the Compasso look and the switch changes to Madeira and back', () => {
    const { container } = render(<App instruments={loadInstruments()} />);
    const page = container.firstElementChild;
    const themeSwitch = screen.getByRole('switch', { name: 'Visual Madeira' });
    expect(page).toHaveAttribute('data-theme', 'measure');
    expect(themeSwitch).not.toBeChecked();

    fireEvent.click(themeSwitch);
    expect(page).toHaveAttribute('data-theme', 'wood');
    expect(themeSwitch).toBeChecked();

    fireEvent.click(themeSwitch);
    expect(page).toHaveAttribute('data-theme', 'measure');
  });

  it('starts in letters and the switch changes to solfège and back, keeping the choices', () => {
    render(<App instruments={loadInstruments()} />);
    const root = screen.getByLabelText<HTMLSelectElement>('Tônica');
    const notationSwitch = screen.getByRole('switch', { name: /solfejo/ });
    const rootText = () => root.selectedOptions[0]?.textContent;
    fireEvent.change(root, { target: { value: 'G#' } });
    expect(notationSwitch).not.toBeChecked();
    expect(rootText()).toBe('G♯');

    fireEvent.click(notationSwitch);
    expect(notationSwitch).toBeChecked();
    expect(rootText()).toBe('Sol♯');

    fireEvent.click(notationSwitch);
    expect(rootText()).toBe('G♯');
  });

  it('keeps the choices on the fretboard when the look changes', () => {
    render(<App instruments={loadInstruments()} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Grau' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Visual Madeira' }));
    expect(screen.getByRole('radio', { name: 'Grau' })).toBeChecked();
  });
});
