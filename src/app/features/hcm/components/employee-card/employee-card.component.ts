import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Employee } from '../../models/employee.model';

@Component({
  selector: 'app-employee-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="p-4 border rounded-lg shadow-sm hover:shadow-md transition-shadow bg-white">
      <div class="flex items-center gap-4">
        <div class="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
          {{ employee?.name?.charAt(0) }}
        </div>
        <div>
          <h3 class="font-semibold text-gray-900">{{ employee?.name }}</h3>
          <p class="text-sm text-gray-500">{{ employee?.designation }}</p>
        </div>
      </div>
    </div>
  `
})
export class EmployeeCardComponent {
  @Input() employee?: Employee;
}
