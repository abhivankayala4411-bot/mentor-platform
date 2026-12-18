import { describe, test, expect } from 'vitest';
import Register from '../Register';

describe('Register Page', () => {
  test('Register component is defined', () => {
    expect(Register).toBeDefined();
    expect(typeof Register).toBe('function');
  });
});
