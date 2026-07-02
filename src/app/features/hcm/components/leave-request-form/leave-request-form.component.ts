import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-leave-request-form',
  standalone: true,
  imports: [CommonModule],
  template: `
    <form class="space-y-4 p-6 border rounded-lg bg-white shadow-sm">
      <h3 class="font-bold text-gray-800">Apply for Leave</h3>
      <div>
        <label class="block text-sm font-medium text-gray-700">Leave Type</label>
        <select class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500">
          <option>Sick Leave</option>
          <option>Annual Leave</option>
        </select>
      </div>
      <button type="button" class="w-full bg-blue-600 text-white py-2 rounded-md font-semibold">Submit Request</button>
    </form>
  `
})
export class LeaveRequestFormComponent { }
