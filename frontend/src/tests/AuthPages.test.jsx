import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Login from '../pages/Login.jsx';
import Register from '../pages/Register.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import { AuthContext } from '../context/AuthContext.jsx';

function renderWithAuth(ui, authOverrides = {}) {
  const authValue = {
    user: null,
    token: null,
    loading: false,
    isAuthenticated: false,
    isAdmin: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    ...authOverrides,
  };

  return {
    authValue,
    ...render(
      <MemoryRouter>
        <ToastProvider>
          <AuthContext.Provider value={authValue}>{ui}</AuthContext.Provider>
        </ToastProvider>
      </MemoryRouter>
    ),
  };
}

describe('Login & Register pages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows validation errors on empty login submit and calls login with valid credentials', async () => {
    const user = userEvent.setup();
    const loginMock = vi.fn().mockResolvedValue({ name: 'Aarav', role: 'USER' });
    renderWithAuth(<Login />, { login: loginMock });

    await user.click(screen.getByRole('button', { name: /Sign In/i }));
    expect(screen.getByText(/Email is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Password is required/i)).toBeInTheDocument();
    expect(loginMock).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/Email Address/i), 'aarav@example.com');
    await user.type(screen.getByLabelText(/Password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(loginMock).toHaveBeenCalledWith({
      email: 'aarav@example.com',
      password: 'Password123!',
    });
  });

  it('validates password confirmation mismatch on registration', async () => {
    const user = userEvent.setup();
    const registerMock = vi.fn();
    renderWithAuth(<Register />, { register: registerMock });

    await user.type(screen.getByLabelText(/Full Name/i), 'Riya Patel');
    await user.type(screen.getByLabelText(/Email Address/i), 'riya@example.com');
    await user.type(screen.getByLabelText(/^Password$/i), 'Password123!');
    await user.type(screen.getByLabelText(/Confirm Password/i), 'Mismatch123!');
    await user.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(screen.getByText(/Passwords do not match/i)).toBeInTheDocument();
    expect(registerMock).not.toHaveBeenCalled();
  });
});
