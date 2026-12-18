import { describe, test, expect } from 'vitest';
import Login from '../Login';

describe('Login Page', () => {
  test('Login component is defined', () => {
    expect(Login).toBeDefined();
    expect(typeof Login).toBe('function');
  });
});
