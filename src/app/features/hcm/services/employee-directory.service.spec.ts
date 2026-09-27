import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import { EmployeeDirectoryService, SEARCH_DEBOUNCE_MS } from './employee-directory.service';
import { API_ENDPOINTS } from '../../../core/constants/api-endpoints.const';
import { environment } from '../../../../environment';

const URL = `${environment.apiUrl}/${environment.apiVersion}${API_ENDPOINTS.HCM.EMPLOYEE_DIRECTORY}`;

/** The two records from the live API, verbatim. */
const SAMPLE = {
  status: true,
  message: '172523 record(s) found',
  data: {
    items: [
      {
        empCode: '000001',
        empID: 408,
        name: 'A. K. Azad ',
        designationName: 'Managing Director',
        departmentName: 'Management',
        jobLocationName: 'Head Office',
        joiningDate: '01-Jan-1985',
        empStatusName: 'Active',
        emailOffice: null,
        email: null,
        phone: null,
        mobile: null,
        pabx: '1001',
      },
      {
        empCode: '000002',
        empID: 409,
        name: 'Md Delwar Hossain ',
        designationName: 'Group Deputy Managing Director',
        departmentName: 'Management',
        jobLocationName: 'Head Office',
        joiningDate: '22-Aug-1992',
        empStatusName: 'Active',
        emailOffice: 'delwar@hameemgroup.com',
        email: 'delwerp2000@yahoo.com',
        phone: null,
        mobile: 'N/A',
        pabx: '1002',
      },
    ],
    totalCount: 172523,
    page: 1,
    pageSize: 50,
    totalPages: 3451,
  },
};

describe('EmployeeDirectoryService', () => {
  let service: EmployeeDirectoryService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(EmployeeDirectoryService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('requests the directory with PascalCase paging params', () => {
    service.load({ page: 2, pageSize: 25 });

    const req = httpMock.expectOne((r) => r.url === URL);
    expect(req.request.params.get('Page')).toBe('2');
    expect(req.request.params.get('PageSize')).toBe('25');
    req.flush(SAMPLE);
  });

  it('omits filters that were not supplied', () => {
    service.load({ page: 1 });

    const req = httpMock.expectOne((r) => r.url === URL);
    expect(req.request.params.has('EmpCode')).toBe(false);
    expect(req.request.params.has('Email')).toBe(false);
    req.flush(SAMPLE);
  });

  it('passes through the supported API filters', () => {
    service.load({ empCode: '000001', email: 'a@b.com', phone: '123', pabx: '1001' });

    const req = httpMock.expectOne((r) => r.url === URL);
    expect(req.request.params.get('EmpCode')).toBe('000001');
    expect(req.request.params.get('Email')).toBe('a@b.com');
    expect(req.request.params.get('Phone')).toBe('123');
    expect(req.request.params.get('Pabx')).toBe('1001');
    req.flush(SAMPLE);
  });

  it('maps the API payload onto grid rows', () => {
    service.load();
    httpMock.expectOne((r) => r.url === URL).flush(SAMPLE);

    const rows = service.rows();
    expect(rows.length).toBe(2);
    expect(rows[0].empId).toBe(408);
    expect(rows[0].empCode).toBe('000001');
    // Trailing whitespace from the source system is trimmed.
    expect(rows[0].name).toBe('A. K. Azad');
    expect(rows[0].department).toBe('Management');
    expect(rows[0].joiningDate).toBe('01-Jan-1985');
  });

  it('prefers the office email and falls back to the personal one', () => {
    service.load();
    httpMock.expectOne((r) => r.url === URL).flush(SAMPLE);

    expect(service.rows()[1].email).toBe('delwar@hameemgroup.com');
  });

  it('normalises null and "N/A" placeholders to empty strings', () => {
    service.load();
    httpMock.expectOne((r) => r.url === URL).flush(SAMPLE);

    const [first, second] = service.rows();
    expect(first.email).toBe('');
    expect(first.phone).toBe('');
    // "N/A" is a placeholder, not a real mobile number.
    expect(second.mobile).toBe('');
  });

  it('records the server paging metadata', () => {
    service.load();
    httpMock.expectOne((r) => r.url === URL).flush(SAMPLE);

    expect(service.totalCount()).toBe(172523);
    expect(service.page()).toBe(1);
    expect(service.pageSize()).toBe(50);
    expect(service.totalPages()).toBe(3451);
    expect(service.loading()).toBe(false);
  });

  it('surfaces an error and clears rows when the request fails', () => {
    service.load();

    // HttpService retries GETs `environment.retryAttempts` times, so the
    // failure only propagates after the initial call plus every retry.
    for (let attempt = 0; attempt <= environment.retryAttempts; attempt++) {
      httpMock
        .expectOne((r) => r.url === URL)
        .flush({ message: 'boom' }, { status: 500, statusText: 'Server Error' });
    }

    expect(service.rows()).toEqual([]);
    expect(service.error()).toBeTruthy();
    expect(service.loading()).toBe(false);
  });

  it('keeps active filters when moving to another page', () => {
    service.load({ empCode: '000001' });
    httpMock.expectOne((r) => r.url === URL).flush(SAMPLE);

    service.goToPage(3);
    const req = httpMock.expectOne((r) => r.url === URL);
    expect(req.request.params.get('EmpCode')).toBe('000001');
    expect(req.request.params.get('Page')).toBe('3');
    req.flush(SAMPLE);
  });

  it('clamps a page request beyond the last page', () => {
    service.load();
    httpMock.expectOne((r) => r.url === URL).flush(SAMPLE);

    service.goToPage(99999);
    const req = httpMock.expectOne((r) => r.url === URL);
    expect(req.request.params.get('Page')).toBe('3451');
    req.flush(SAMPLE);
  });

  describe('search', () => {
    it('debounces keystrokes into a single request', async () => {
      service.search('0');
      service.search('00');
      service.search('000001');
      // Nothing should have been sent before the debounce window elapses.
      httpMock.expectNone((r) => r.url === URL);

      await new Promise((resolve) => setTimeout(resolve, SEARCH_DEBOUNCE_MS + 50));

      const req = httpMock.expectOne((r) => r.url === URL);
      expect(req.request.params.get('EmpCode')).toBe('000001');
      req.flush(SAMPLE);
    });

    it('sends an email search to the Email parameter', async () => {
      service.search('delwar@hameemgroup.com');
      await new Promise((resolve) => setTimeout(resolve, SEARCH_DEBOUNCE_MS + 50));

      const req = httpMock.expectOne((r) => r.url === URL);
      expect(req.request.params.get('Email')).toBe('delwar@hameemgroup.com');
      req.flush(SAMPLE);
    });

    it('resets to page 1 when a new search runs', async () => {
      service.search('1001');
      await new Promise((resolve) => setTimeout(resolve, SEARCH_DEBOUNCE_MS + 50));

      const req = httpMock.expectOne((r) => r.url === URL);
      expect(req.request.params.get('Page')).toBe('1');
      expect(req.request.params.get('Pabx')).toBe('1001');
      req.flush(SAMPLE);
    });

    it('sends a name search to the Name parameter', async () => {
      service.search('Delwar');
      await new Promise((resolve) => setTimeout(resolve, SEARCH_DEBOUNCE_MS + 50));

      const req = httpMock.expectOne((r) => r.url === URL);
      expect(req.request.params.get('Name')).toBe('Delwar');
      expect(service.searchNote()).toContain('all employees');
      req.flush(SAMPLE);
    });

    it('sends only the matched field, leaving the others unset', async () => {
      service.search('Delwar');
      await new Promise((resolve) => setTimeout(resolve, SEARCH_DEBOUNCE_MS + 50));

      const req = httpMock.expectOne((r) => r.url === URL);
      expect(req.request.params.has('EmpCode')).toBe(false);
      expect(req.request.params.has('Email')).toBe(false);
      req.flush(SAMPLE);
    });

    it('clears the note and refetches when the search box is emptied', async () => {
      service.search('Delwar');
      await new Promise((resolve) => setTimeout(resolve, SEARCH_DEBOUNCE_MS + 50));
      httpMock.expectOne((r) => r.url === URL).flush(SAMPLE);
      expect(service.searchNote()).toBeTruthy();

      service.search('');
      await new Promise((resolve) => setTimeout(resolve, SEARCH_DEBOUNCE_MS + 50));

      // Clearing reloads the unfiltered first page.
      const req = httpMock.expectOne((r) => r.url === URL);
      expect(req.request.params.has('Name')).toBe(false);
      req.flush(SAMPLE);

      expect(service.searchNote()).toBeNull();
    });
  });

  it('handles a null items array', () => {
    service.load();
    httpMock
      .expectOne((r) => r.url === URL)
      .flush({ status: true, message: '', data: { ...SAMPLE.data, items: null } });

    expect(service.rows()).toEqual([]);
  });
});
