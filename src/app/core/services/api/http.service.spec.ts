import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import { ApiError, HttpService } from './http.service';
import { environment } from '../../../../environment';

const URL = `${environment.apiUrl}/${environment.apiVersion}/auth/login`;

describe('HttpService error messages', () => {
  let service: HttpService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(HttpService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  function postAndCapture(): { error?: ApiError } {
    const result: { error?: ApiError } = {};
    service.postRaw('/auth/login', {}).subscribe({ error: (e: ApiError) => (result.error = e) });
    return result;
  }

  it('uses the backend ApiResponseDto message on a 400', () => {
    const result = postAndCapture();
    httpMock
      .expectOne(URL)
      .flush(
        { status: false, message: 'Invalid credentials.', data: null },
        { status: 400, statusText: 'OK' },
      );

    expect(result.error?.statusCode).toBe(400);
    expect(result.error?.message).toBe('Invalid credentials.');
  });

  it('reads PascalCase Message and ProblemDetails title', () => {
    const pascal = postAndCapture();
    httpMock.expectOne(URL).flush({ Message: 'Account locked.' }, { status: 403, statusText: '' });
    expect(pascal.error?.message).toBe('Account locked.');

    const problem = postAndCapture();
    httpMock
      .expectOne(URL)
      .flush({ title: 'One or more validation errors occurred.' }, { status: 400, statusText: '' });
    expect(problem.error?.message).toBe('One or more validation errors occurred.');
  });

  it('falls back to the generic message when the body has none', () => {
    const result = postAndCapture();
    httpMock.expectOne(URL).flush(null, { status: 500, statusText: 'Server Error' });
    expect(result.error?.message).toMatch(/^Server Error: 500/);
  });

  it('reports an unreachable server for status 0', () => {
    const result = postAndCapture();
    httpMock.expectOne(URL).error(new ProgressEvent('error'), { status: 0 });
    expect(result.error?.message).toBe(
      'Unable to reach the server. Please check your connection and try again.',
    );
  });
});
