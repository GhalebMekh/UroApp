import { describe, expect, it } from 'vitest';
import { greetingFor, greetingName, initialsOf } from './homeText';

describe('home header text', () => {
  it('greets by time of day', () => {
    expect(greetingFor(6)).toBe('Good morning');
    expect(greetingFor(13)).toBe('Good afternoon');
    expect(greetingFor(21)).toBe('Good evening');
    expect(greetingFor(2)).toBe('Good evening');
  });

  it('greets with the title and first name', () => {
    expect(greetingName('Dr Ghaleb Al-Mekhlafi')).toBe('Dr Ghaleb');
    expect(greetingName('dr. sara ali')).toBe('Dr sara');
    expect(greetingName('Ahmed Saleh')).toBe('Ahmed');
    expect(greetingName('  ')).toBe('');
  });

  it('takes first and last initials and skips a title', () => {
    expect(initialsOf('Dr Ghaleb Al-Mekhlafi')).toBe('GA');
    expect(initialsOf('Dr. Sara')).toBe('S');
    expect(initialsOf('  ghaleb  ')).toBe('G');
    expect(initialsOf('غالب المخلافي')).toBe('غا');
    expect(initialsOf('')).toBe('');
  });
});
