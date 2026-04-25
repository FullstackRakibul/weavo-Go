# WeavoGo API Integration Architecture

## Overview

This guide provides a complete implementation of a scalable, professional API integration layer for the WeavoGo Angular ERP application. The architecture follows industry best practices with environment-based configuration, a core HTTP client, centralized API endpoints, and feature-specific services.

## Key Features

✅ **Environment-Based Configuration** - Different settings for dev, staging, and production
✅ **Centralized API Endpoints** - Single source of truth for all API paths
✅ **Core HTTP Client** - Retry logic, timeout handling, automatic error handling
✅ **Base API Service** - CRUD operations with built-in mock data support
✅ **Feature Services** - Module-specific services extending base functionality
✅ **Signal-Based State Management** - Angular Signals for reactive state
✅ **Auth Interceptor** - Automatic token injection and session management
✅ **Type Safety** - Full TypeScript support with interfaces for all entities
✅ **Mock API Mode** - Develop without backend, toggle with environment setting

## Architecture Overview

```
Components
    ↓
Feature Services (HcmService, AdministrationService, etc.)
    ↓
BaseApiService (Abstract CRUD base)
    ↓
HttpService (Core HTTP client)
    ↓
Auth Interceptor (Token injection & session handling)
    ↓
Angular HttpClient
    ↓
Backend API
```

## File Structure

```
src/
├── environments/
│   ├── environment.ts                    # Development config
│   ├── environment.prod.ts               # Production config
│   └── environment.staging.ts            # Staging config
│
├── app/
│   ├── core/
│   │   ├── constants/
│   │   │   └── api-endpoints.const.ts    # Centralized endpoints
│   │   ├── services/
│   │   │   └── api/
│   │   │       ├── http.service.ts       # Core HTTP client
│   │   │       ├── base-api.service.ts   # Abstract CRUD base
│   │   │       └── API_INTEGRATION_GUIDE.ts  # This documentation
│   │   └── auth/
│   │       └── interceptors/
│   │           └── auth.interceptor.ts   # Auth token management
│   │
│   └── features/
│       ├── hcm/
│       │   ├── models/
│       │   │   └── hcm.models.ts        # Employee, Attendance, etc.
│       │   └── services/
│       │       └── hcm.service.ts       # HCM API service
│       ├── administration/
│       │   ├── models/
│       │   │   └── administration.models.ts    # User, Role, etc.
│       │   └── services/
│       │       └── administration.service.ts  # Admin API service
│       └── production/
│           ├── models/
│           │   └── production.models.ts    # Order, Line, etc.
│           └── services/
│               └── production.service.ts  # Production API service
│
└── app.config.ts  # Configured with HttpClient & auth interceptor
```

## Environment Configuration

Each environment has its own configuration file:

### Development (`environment.ts`)
```typescript
{
  production: false,
  apiUrl: 'http://localhost:3000/api',
  timeout: 30000,
  retryAttempts: 3,
  features: {
    mockApi: false,      // Set to true for mock data
    logging: true        // Enable request logging
  }
}
```

### Production (`environment.prod.ts`)
```typescript
{
  production: true,
  apiUrl: 'https://api.weavogo.com/api',
  timeout: 30000,
  retryAttempts: 2,
  features: {
    mockApi: false,
    logging: false
  }
}
```

## API Endpoints Registry

All endpoints are centralized in `api-endpoints.const.ts`:

```typescript
API_ENDPOINTS.HCM.EMPLOYEES              // /hcm/employees
API_ENDPOINTS.HCM.EMPLOYEE_BY_ID('1')    // /hcm/employees/1
API_ENDPOINTS.HCM.ATTENDANCE              // /hcm/attendance
API_ENDPOINTS.ADMIN.USERS                 // /admin/users
API_ENDPOINTS.ADMIN.ROLES                 // /admin/roles
API_ENDPOINTS.PRODUCTION.ORDERS           // /production/orders
// ... and many more
```

## Core HTTP Service

The `HttpService` provides low-level HTTP operations:

```typescript
this.http.get<T>(endpoint, params?)           // GET with retry
this.http.post<T>(endpoint, body, options?)   // POST
this.http.put<T>(endpoint, body)              // PUT
this.http.patch<T>(endpoint, body)            // PATCH
this.http.delete<T>(endpoint)                 // DELETE
this.http.upload<T>(endpoint, file, data?)    // File upload
this.http.download(endpoint, params?)         // File download
```

All methods include:
- ✅ Automatic retry logic (configurable attempts)
- ✅ Request timeout (configurable)
- ✅ Global error handling
- ✅ Consistent response wrapper format

## Base API Service

The `BaseApiService` provides CRUD operations with Signals:

```typescript
// Public read-only signals
hcmService.items$        // Current items list
hcmService.loading$      // Loading state
hcmService.error$        // Error message

// Public computed values
hcmService.count         // Number of items
hcmService.hasItems      // Boolean: items.length > 0
hcmService.isLoading     // Loading state

// CRUD Methods
hcmService.getAll()                    // Fetch all into state
hcmService.getById(id)                 // Fetch single item
hcmService.create(data)                // Create new item
hcmService.update(id, data)            // Update item
hcmService.delete(id)                  // Delete item
hcmService.reset()                     // Clear state
```

## Feature Services

Each feature module has a dedicated service. Example: **HCM Service**

```typescript
@Injectable({ providedIn: 'root' })
export class HcmService extends BaseApiService<Employee> {
  // Inherits: items$, loading$, error$, count, hasItems, isLoading
  // Inherits: getAll(), getById(), create(), update(), delete(), reset()
  
  // Feature-specific methods:
  getAttendanceRecords(employeeId, month?)
  submitLeaveRequest(request)
  processPayroll(month)
  getEmployeePerformance(employeeId, year?)
}
```

### Included Services

1. **HcmService** - Employee management, attendance, leave, payroll, performance
2. **AdministrationService** - User/role/permission management, audit logs, sessions
3. **ProductionService** - Orders, work progress, lines, operators, bundles, quality

## Component Usage

### Simple List with Loading & Error States

```typescript
@Component({
  selector: 'app-employee-list',
  standalone: true,
  template: `
    @if (hcmService.isLoading()) {
      <app-loading-spinner />
    } @else if (hcmService.error()) {
      <div class="text-destructive">{{ hcmService.error() }}</div>
    } @else {
      <div class="space-y-2">
        @for (emp of hcmService.items$(); track emp.id) {
          <div class="p-4 border rounded">
            <h3>{{ emp.firstName }} {{ emp.lastName }}</h3>
            <p class="text-sm text-muted">{{ emp.email }}</p>
          </div>
        }
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class EmployeeListComponent implements OnInit {
  readonly hcmService = inject(HcmService);

  ngOnInit(): void {
    this.hcmService.getAll();
  }
}
```

### Detail View with API Call

```typescript
export class EmployeeDetailComponent implements OnInit {
  private hcmService = inject(HcmService);
  private route = inject(ActivatedRoute);

  readonly employee = signal<Employee | null>(null);
  readonly isLoading = signal(false);

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.isLoading.set(true);
        this.hcmService.getById(id).subscribe({
          next: (response) => {
            this.employee.set(response.data);
            this.isLoading.set(false);
          },
          error: (err) => {
            this.isLoading.set(false);
          }
        });
      }
    });
  }
}
```

### CRUD Operations

```typescript
// Create
this.hcmService.create({
  firstName: 'John',
  lastName: 'Doe',
  email: 'john@weavo.com',
  department: 'Production',
  position: 'Operator',
  status: 'active',
  joinDate: '2024-04-20'
}).subscribe({
  next: (response) => {
    console.log('Employee created:', response.data);
  },
  error: (err) => {
    console.error('Creation failed:', err);
  }
});

// Update
this.hcmService.update(employeeId, {
  department: 'Quality',
  position: 'QC Inspector'
}).subscribe({
  next: () => console.log('Updated'),
  error: (err) => console.error(err)
});

// Delete
this.hcmService.delete(employeeId).subscribe({
  next: () => console.log('Deleted'),
  error: (err) => console.error(err)
});
```

### Feature-Specific Methods

```typescript
// Attendance Management
this.hcmService.getAttendanceRecords(employeeId, 'April')
  .subscribe(records => {
    console.log('Attendance records:', records);
  });

// Leave Requests
this.hcmService.submitLeaveRequest({
  employeeId: 'emp-1',
  leaveType: 'annual',
  startDate: '2024-04-25',
  endDate: '2024-04-27',
  reason: 'Family vacation'
}).subscribe(response => {
  console.log('Leave request submitted:', response.requestId);
});

// Payroll Processing
this.hcmService.processPayroll('April')
  .subscribe(payrollRecords => {
    console.log('Payroll processed:', payrollRecords);
  });

// Performance Reviews
this.hcmService.getEmployeePerformance(employeeId, 2024)
  .subscribe(reviews => {
    console.log('Performance reviews:', reviews);
  });
```

## Authentication Interceptor

The auth interceptor automatically:
- Injects Bearer token into all requests
- Handles 401 (Unauthorized) responses by redirecting to login
- Handles 403 (Forbidden) responses with warnings
- No manual configuration needed

Registered in `app.config.ts`:

```typescript
provideHttpClient(withInterceptors([authInterceptor]))
```

## Development Features

### Mock API Mode

During development, enable mock data to work without a backend:

```typescript
// src/environments/environment.ts
export const environment = {
  // ...
  features: {
    mockApi: true,  // ← Enable mock mode
    logging: true
  }
};
```

Services automatically return mock data when enabled.

### Request Logging

Enable request logging for debugging:

```typescript
export const environment = {
  // ...
  features: {
    mockApi: false,
    logging: true  // ← Enable logging
  }
};
```

All API requests and errors are logged to the browser console.

## API Response Format

All successful responses follow this format:

```typescript
interface ApiResponse<T> {
  success: boolean;      // true for success
  data: T;               // The actual data
  message?: string;      // Optional message
  timestamp: string;     // ISO timestamp
  statusCode: number;    // HTTP status code
}
```

## Error Handling

Errors are automatically handled and formatted:

```typescript
interface ApiError {
  statusCode: number;    // HTTP status code
  message: string;       // Error message
  error: string;         // Error type/code
  timestamp: string;     // ISO timestamp
  path: string;          // Request path
}
```

Components receive errors through Observable error handler:

```typescript
.subscribe({
  next: (response) => { /* success */ },
  error: (err: ApiError) => {
    console.error(err.message);
    if (err.statusCode === 401) {
      // Handle unauthorized
    }
  }
})
```

## Best Practices

### 1. Always Use Type-Safe Endpoints
```typescript
// ✅ Good - uses centralized constants
API_ENDPOINTS.HCM.EMPLOYEES

// ❌ Bad - hardcoded string
'/hcm/employees'
```

### 2. Use OnPush Change Detection
```typescript
// ✅ Good
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush
})

// ❌ Bad (default)
```

### 3. Track Loops with Unique Identifiers
```typescript
// ✅ Good
@for (item of items(); track item.id) {
  {{ item.name }}
}

// ❌ Bad
@for (item of items(); track item) {
  {{ item.name }}
}
```

### 4. Handle Loading and Error States
```typescript
// ✅ Good - shows all states
@if (isLoading()) { Loading... }
@else if (error()) { Error: {{ error() }} }
@else { Display data }

// ❌ Bad - ignores states
Display data only
```

### 5. Unsubscribe from Observables
```typescript
// ✅ Good - using takeUntilDestroyed
this.service.getData()
  .pipe(takeUntilDestroyed(this.destroyRef))
  .subscribe(...)

// ❌ Bad - potential memory leak
this.service.getData().subscribe(...)
```

## Configuration for Different Environments

### Development
- Backend: `localhost:3000`
- Mock API: Enable for standalone work
- Logging: Enabled for debugging

### Staging
- Backend: `https://staging-api.weavogo.com`
- Mock API: Disabled
- Logging: Enabled for debugging

### Production
- Backend: `https://api.weavogo.com`
- Mock API: Disabled
- Logging: Disabled for performance
- Retry: 2 attempts instead of 3

Build for different environments:

```bash
# Development
npm start

# Build for staging
ng build --configuration staging

# Build for production
ng build --configuration production
```

## Adding New Services

To add a new feature service:

1. **Create Models** - `src/app/features/[module]/models/[module].models.ts`
2. **Create Service** - `src/app/features/[module]/services/[module].service.ts`
3. **Extend BaseApiService** - Implement abstract methods
4. **Add Endpoints** - Register in `api-endpoints.const.ts`
5. **Use in Components** - Inject service and use state/methods

Example template:

```typescript
@Injectable({ providedIn: 'root' })
export class NewModuleService extends BaseApiService<Entity> {
  private http = inject(HttpService);

  protected getBaseEndpoint(): string {
    return API_ENDPOINTS.MODULE.ENTITIES;
  }

  protected getMockData(): Entity[] {
    return [/* mock data */];
  }

  // Add module-specific methods
  customMethod(): Observable<CustomType> {
    return this.http.get<CustomType>('/endpoint');
  }
}
```

## Troubleshooting

### 401 Unauthorized
- **Cause**: Token expired or invalid
- **Solution**: Service automatically redirects to login

### 403 Forbidden
- **Cause**: User lacks permissions
- **Solution**: Check user roles and permissions in admin panel

### Network Timeout
- **Cause**: Request took too long
- **Solution**: Check backend health, increase timeout in environment

### CORS Errors
- **Cause**: Backend doesn't allow cross-origin requests
- **Solution**: Configure CORS on backend API

## Performance Considerations

- ✅ Services use Signals for efficient change detection
- ✅ Components use OnPush change detection strategy
- ✅ Lazy-loaded feature modules reduce bundle size
- ✅ Centralized HTTP client reuses connections
- ✅ Mock mode enables development without backend latency

## Security

- ✅ Auth interceptor automatically injects Bearer tokens
- ✅ Sensitive data not logged in production
- ✅ HTTPS enforced in production environment
- ✅ Session revocation on logout
- ✅ 401 redirects to login on token expiration

## Next Steps

1. ✅ Environment files created
2. ✅ Core HTTP service implemented
3. ✅ Base API service created
4. ✅ Feature services for HCM, Admin, Production
5. ✅ Auth interceptor configured
6. 🔄 **Implement components** using these services
7. 🔄 **Create unit tests** for services
8. 🔄 **Add remaining feature services** (Inventory, Quality, etc.)
9. 🔄 **Backend API** integration and testing

## References

- [Angular HTTP Client](https://angular.io/guide/http)
- [Angular Signals](https://angular.io/guide/signals)
- [Angular Interceptors](https://angular.io/guide/http-interceptors)
- [RxJS Operators](https://rxjs.dev/operator-decision-tree)

---

**Author**: WeavoGo Development Team
**Last Updated**: April 2024
**Angular Version**: 21.2.0+
