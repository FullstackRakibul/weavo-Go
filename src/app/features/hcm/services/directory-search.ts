import type { EmployeeDirectoryQuery } from '../models/employee-directory.model';

/** Which API field a search term was routed to, or `name` for the local fallback. */
export type DirectorySearchField = 'empCode' | 'email' | 'pabx' | 'phone' | 'name';

export interface DirectorySearchPlan {
  readonly field: DirectorySearchField;
  readonly term: string;
  /** API query for a server-side field; `null` when handled client-side. */
  readonly query: EmployeeDirectoryQuery | null;
  /** Message describing what is being searched, shown under the toolbar. */
  readonly note: string | null;
}

/** PABX extensions in this directory are short numbers, e.g. "1001". */
const PABX_MAX_DIGITS = 5;
/** Employee codes are zero-padded to six digits, e.g. "000001". */
const EMP_CODE_MIN_DIGITS = 6;

/**
 * Routes a single search box onto the directory API's separate filter fields.
 *
 * The endpoint exposes EmpCode, Email, Phone and Pabx but no name filter, so
 * anything that does not look like one of those falls back to filtering the
 * rows already loaded.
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
    // and both are longer than a PABX extension. Note that phone numbers here
    // also start with "0", so length must be checked before any zero-padding.
    if (digits.length > EMP_CODE_MIN_DIGITS) {
      return {
        field: 'phone',
        term,
        query: { phone: term },
        note: `Searching all employees by phone for “${term}”.`,
      };
    }
    if (digits.length === EMP_CODE_MIN_DIGITS) {
      return {
        field: 'empCode',
        term,
        query: { empCode: term },
        note: `Searching all employees by ID for “${term}”.`,
      };
    }
    if (digits.length <= PABX_MAX_DIGITS) {
      return {
        field: 'pabx',
        term,
        query: { pabx: term },
        note: `Searching all employees by PABX for “${term}”.`,
      };
    }
  }

  // Text that is not a code, email or number — the API cannot search it.
  return {
    field: 'name',
    term,
    query: null,
    note: 'Name search filters the loaded page only. Search by ID, email, phone or PABX to search all employees.',
  };
}
