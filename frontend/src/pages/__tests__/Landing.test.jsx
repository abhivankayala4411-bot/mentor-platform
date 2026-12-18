import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Landing from '../Landing';

describe('Landing Page', () => {
  test('renders landing page heading', () => {
    render(
      <BrowserRouter>
        <Landing />
      </BrowserRouter>
    );
    expect(screen.getByText(/Learn through real-time/i)).toBeInTheDocument();
  });

  test('renders start learning button', () => {
    render(
      <BrowserRouter>
        <Landing />
      </BrowserRouter>
    );
    expect(screen.getByText(/Start learning/i)).toBeInTheDocument();
  });

  test('renders become a mentor button', () => {
    render(
      <BrowserRouter>
        <Landing />
      </BrowserRouter>
    );
    expect(screen.getByText(/Become a mentor/i)).toBeInTheDocument();
  });
});
