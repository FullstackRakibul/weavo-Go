import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-roles',
  standalone: true,
  imports: [CommonModule],
  template: `<h2 class="text-2xl font-bold">Roles Management</h2><p>Manage roles and permissions here.</p>`,
  styles: []
})
export class RolesComponent { }
