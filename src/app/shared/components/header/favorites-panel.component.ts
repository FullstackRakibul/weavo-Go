import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { LucideAngularModule, Star, ArrowRight, ExternalLink, X } from 'lucide-angular';
import { FavoritePage } from './types';

@Component({
    selector: 'app-favorites-panel',
    standalone: true,
    imports: [LucideAngularModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
    @if (isOpen) {
      <div class="absolute top-full right-0 mt-2 w-80 rounded-xl border border-gray-200
                  bg-white shadow-xl z-50 overflow-hidden origin-top-right">

        <!-- Header -->
        <div class="px-4 py-3 border-b border-gray-100 bg-gray-50/60 flex items-center justify-between shrink-0">
          <div class="flex items-center gap-2">
            <lucide-icon [img]="StarIcon" class="w-4 h-4 text-amber-500 fill-amber-500"></lucide-icon>
            <h3 class="text-sm font-semibold text-gray-800 tracking-tight">Starred Pages</h3>
          </div>
          <span class="text-[10px] font-medium text-gray-500 bg-white px-2 py-0.5 rounded-full border border-gray-200">
            {{ favorites.length }} Saved
          </span>
        </div>

        <!-- Content -->
        <div class="overflow-y-auto max-h-[320px]">
          @if (favorites.length > 0) {
            <div class="p-1">
              @for (page of favorites; track page.title) {
                <button class="w-full text-left px-3 py-2.5 rounded-lg hover:bg-gray-50 transition-all duration-200
                               flex items-start gap-3 group border border-transparent hover:border-gray-100 cursor-pointer">
                  <div class="mt-0.5 w-8 h-8 rounded-md bg-amber-50 text-amber-600 flex items-center justify-center
                              shrink-0 group-hover:bg-amber-500 group-hover:text-white transition-colors">
                    <span class="text-xs font-bold">{{ page.title.charAt(0) }}</span>
                  </div>
                  <div class="flex-1 min-w-0">
                    <div class="flex items-center justify-between mb-0.5">
                      <span class="text-sm font-medium text-gray-800 truncate group-hover:text-indigo-600 transition-colors">
                        {{ page.title }}
                      </span>
                      <lucide-icon [img]="ExternalLinkIcon" class="w-3 h-3 text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity"></lucide-icon>
                    </div>
                    <div class="flex items-center gap-1.5">
                      <span class="inline-block w-1.5 h-1.5 rounded-full bg-gray-200 group-hover:bg-indigo-300"></span>
                      <span class="text-[11px] text-gray-400 uppercase tracking-wide font-medium">{{ page.module }}</span>
                    </div>
                  </div>
                </button>
              }
            </div>
          } @else {
            <div class="px-6 py-8 text-center flex flex-col items-center">
              <div class="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-3">
                <lucide-icon [img]="StarIcon" class="w-6 h-6 text-gray-300"></lucide-icon>
              </div>
              <p class="text-sm font-medium text-gray-700">No favorites yet</p>
              <p class="text-xs text-gray-400 mt-1 max-w-[200px]">
                Star pages you visit frequently to access them quickly from here.
              </p>
            </div>
          }
        </div>

        <!-- Footer -->
        <div class="p-2 border-t border-gray-100 bg-gray-50/40">
          <button class="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-medium
                         text-gray-400 hover:text-gray-700 hover:bg-white border border-transparent
                         hover:border-gray-200 transition-all cursor-pointer">
            <span>Manage Favorites</span>
            <lucide-icon [img]="ArrowRightIcon" class="w-3 h-3"></lucide-icon>
          </button>
        </div>
      </div>
    }
  `,
    styles: [`:host { display: contents; }`]
})
export class FavoritesPanelComponent {
    @Input() isOpen = false;
    @Input() favorites: FavoritePage[] = [];
    @Output() onClose = new EventEmitter<void>();

    readonly StarIcon = Star;
    readonly ArrowRightIcon = ArrowRight;
    readonly ExternalLinkIcon = ExternalLink;
    readonly XIcon = X;
}
