import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-hcm',
  standalone: true,
  imports: [CommonModule, RouterOutlet],
  templateUrl: './hcm.component.html',
  styleUrls: ['./hcm.component.css']
})
export class HcmComponent { }
