import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-attendance-chart',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="p-6 border rounded-lg bg-white shadow-sm">
      <h3 class="font-bold mb-4 text-gray-800">Attendance Overview</h3>
      <div class="flex items-end gap-2 h-40">
        <div class="w-1/4 bg-green-500 h-[80%] rounded-t"></div>
        <div class="w-1/4 bg-blue-500 h-[60%] rounded-t"></div>
        <div class="w-1/4 bg-yellow-500 h-[30%] rounded-t"></div>
        <div class="w-1/4 bg-red-500 h-[10%] rounded-t"></div>
      </div>
    </div>
  `
})
export class AttendanceChartComponent { }
