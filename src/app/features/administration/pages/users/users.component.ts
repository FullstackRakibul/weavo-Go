import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule],
  template: `<h2 class="text-2xl font-bold">User Management</h2><p>Manage users here.</p>`,
  styles: []
})
export class UsersComponent { }
