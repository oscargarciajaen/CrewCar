import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App';

describe('App', () => {
  it('muestra el nombre del proyecto CrewCar', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'CrewCar' })).toBeInTheDocument();
  });

  it('muestra el subtítulo de recambios', () => {
    render(<App />);
    expect(screen.getByText('Recambios de coche, técnicos y seguros.')).toBeInTheDocument();
  });
});
