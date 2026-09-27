import type { EmployeeDirectoryQuery } from '../models/employee-directory.model';

/** Which API field a search term was routed to. */
export type DirectorySearchField = 'empCode' | 'email' | 'pabx' | 'phone' | 'name';

export interface DirectorySearchPlan {
  readonly field: DirectorySearchField;
  readonly term: string;
  /** API query for the matched field. Never null — every field is searchable. */
  readonly query: EmployeeDirectoryQuery;
  /** Message describing what is being searched, shown under the toolbar. */
  readonly note: string | null;
}

/** PABX extensions in this directory are short numbers, e.g. "1001". */
const PABX_MAX_DIGITS = 5;
/** Employee codes are zero-padded to six digits, e.g. "000001". */
const EMP_CODE_DIGITS = 6;

/**
 * Routes a single search box onto the directory API's separate filter fields.
 *
 * Backend matching (Calcifer EmployeeDirectoryService):
 *   EmpCode — prefix  (LIKE 'x%')
 *   Name    — contains (LIKE '%x%')
 *   Phone   — contains, across Phone OR Mobile
 *   Pabx    — contains
 *   Email   — contains, across Email OR EmailOffice
 *
 * Every field is server-side, so a search always covers the whole directory.
 */
export function planDirectorySearch(raw: string): DirectorySearchPlan {
  const term = raw.trim();

  if (!term) {
    return { field: 'name', term: '', query: {}, note: null };
  }

  // An "@" is unambiguous — treat it as an email even when partial.
  if (term.includes('@')) {
    return {
      field: 'email',
      term,
      query: { email: term },
      note: `Searching all employees by email for “${term}”.`,
    };
  }

  const digits = term.replace(/[\s()+-]/g, '');
  if (/^\d+$/.test(digits)) {
    // Longest first: phone numbers are longer than the 6-digit employee codes,
    // and both are longer than a PABX extension. Phone numbers here also start
    // with "0", so length must be checked before any zero-padding.
    if (digits.length > EMP_CODE_DIGITS) {
      return {
        field: 'phone',
        term,
        query: { phone: term },
        note: `Searching all employees by phone for “${term}”.`,
      };
    }
    if (digits.length === EMP_CODE_DIGITS) {
      return {
        field: 'empCode',
        term,
        query: { empCode: term },
        note: `Searching all employees by ID for “${term}”.`,
      };
    }
    // Shorter numbers are ambiguous: a partial ID (EmpCode is a prefix match)
    // or a PABX extension. PABX is the more common lookup for a short number.
    if (digits.length <= PABX_MAX_DIGITS) {
      return {
        field: 'pabx',
        term,
        query: { pabx: term },
        note: `Searching all employees by PABX for “${term}”. Enter ${EMP_CODE_DIGITS} digits to search by ID.`,
      };
    }
  }

  // Anything else is a name — the API matches it anywhere in the Name field.
  return {
    field: 'name',
    term,
    query: { name: term },
    note: `Searching all employees by name for “${term}”.`,
  };
}
