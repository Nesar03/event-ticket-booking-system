import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../App.jsx';

describe('App smoke test', () => {
  it('renders EventPass heading', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /EventPass/i })).toBeInTheDocument();
  });
});
