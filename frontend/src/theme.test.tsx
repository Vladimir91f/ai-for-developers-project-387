import { describe, expect, it } from 'vitest';
import { theme } from './theme';

describe('theme', () => {
  it('делает основной цвет кнопок оранжевым', () => {
    expect(theme.primaryColor).toBe('orange');
  });
});
