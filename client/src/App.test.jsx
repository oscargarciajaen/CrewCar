import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import App from './App';

describe('App', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(() =>
      Promise.resolve(new Response(JSON.stringify({ status: 'ok', db: 'up' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }))
    ));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('muestra el nombre del proyecto CrewCar', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'CrewCar' })).toBeInTheDocument();
  });

  it('muestra el subtítulo de recambios', () => {
    render(<App />);
    expect(screen.getByText('Recambios de coche, técnicos y seguros.')).toBeInTheDocument();
  });

  it('muestra que la API responde y MongoDB también cuando devuelve 200', async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.getByTestId('mensaje-api')).toHaveTextContent(
        'La API responde y MongoDB también.'
      );
    });
  });

  it('muestra que la API responde pero MongoDB no está disponible cuando devuelve 503', async () => {
    vi.stubGlobal('fetch', vi.fn(() =>
      Promise.resolve(new Response(JSON.stringify({ status: 'error', db: 'down' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }))
    ));
    render(<App />);
    await waitFor(() => {
      expect(screen.getByTestId('mensaje-api')).toHaveTextContent(
        'La API responde, pero MongoDB no está disponible.'
      );
    });
  });

  it('muestra que no se ha podido consultar la API cuando la API no responde', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('Failed to fetch'))));
    render(<App />);
    await waitFor(() => {
      expect(screen.getByTestId('mensaje-api')).toHaveTextContent(
        'No se ha podido consultar la API.'
      );
    });
  });
});
