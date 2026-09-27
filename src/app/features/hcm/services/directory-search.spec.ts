import { describe, expect, it } from 'vitest';
import { planDirectorySearch } from './directory-search';

describe('planDirectorySearch', () => {
  it('routes a zero-padded employee code to EmpCode', () => {
    const plan = planDirectorySearch('000001');
    expect(plan.field).toBe('empCode');
    expect(plan.query).toEqual({ empCode: '000001' });
  });

  it('routes a six-digit number to EmpCode', () => {
    expect(planDirectorySearch('172523').field).toBe('empCode');
  });

  it('routes anything containing @ to Email', () => {
    const plan = planDirectorySearch('delwar@hameemgroup.com');
    expect(plan.field).toBe('email');
    expect(plan.query).toEqual({ email: 'delwar@hameemgroup.com' });
  });

  it('routes a partial email to Email', () => {
    expect(planDirectorySearch('@hameemgroup').field).toBe('email');
  });

  it('routes a short extension to Pabx', () => {
    const plan = planDirectorySearch('1001');
    expect(plan.field).toBe('pabx');
    expect(plan.query).toEqual({ pabx: '1001' });
  });

  it('routes a long number to Phone', () => {
    const plan = planDirectorySearch('01712345678');
    expect(plan.field).toBe('phone');
    expect(plan.query).toEqual({ phone: '01712345678' });
  });

  it('ignores punctuation when classifying a phone number', () => {
    expect(planDirectorySearch('+880 171-234 5678').field).toBe('phone');
  });

  it('prefers phone over employee code for numbers longer than 6 digits', () => {
    // Local mobile numbers start with "0" like a padded code, so length wins.
    expect(planDirectorySearch('01712345678').field).toBe('phone');
    expect(planDirectorySearch('0171234').field).toBe('phone');
  });

  it('classifies numbers at the code/extension boundary', () => {
    expect(planDirectorySearch('000001').field).toBe('empCode'); // exactly 6
    expect(planDirectorySearch('10015').field).toBe('pabx'); // 5 or fewer
  });

  it('routes plain text to the Name filter', () => {
    const plan = planDirectorySearch('Delwar');
    expect(plan.field).toBe('name');
    expect(plan.query).toEqual({ name: 'Delwar' });
    expect(plan.note).toContain('all employees');
  });

  it('routes a multi-word name to the Name filter', () => {
    expect(planDirectorySearch('Md Delwar Hossain').query).toEqual({
      name: 'Md Delwar Hossain',
    });
  });

  it('treats an empty term as a cleared search', () => {
    const plan = planDirectorySearch('   ');
    expect(plan.term).toBe('');
    expect(plan.query).toEqual({});
    expect(plan.note).toBeNull();
  });

  it('explains the scope for every searchable field', () => {
    for (const term of ['000001', 'a@b.com', '1001', '01712345678', 'Delwar']) {
      expect(planDirectorySearch(term).note).toContain('all employees');
    }
  });

  it('never returns a null query, since every field is server-side', () => {
    for (const term of ['000001', 'a@b.com', '1001', '01712345678', 'Delwar']) {
      expect(planDirectorySearch(term).query).not.toBeNull();
    }
  });
});
