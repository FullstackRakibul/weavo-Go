import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

/**
 * Shows mail HTML in a sandboxed iframe. This is the only component in Mail
 * Console that turns template HTML into markup, and the only place allowed
 * to call bypassSecurityTrustHtml.
 *
 * Why the bypass: Angular sanitises `[srcdoc]` as HTML and strips inline
 * `style` attributes, which mail relies on, so the preview would look
 * broken. It is safe here because the iframe has an empty, static
 * `sandbox` attribute: no scripts, no same-origin access, no forms, no
 * popups, no top navigation. Never add allow-scripts or allow-same-origin,
 * and never bind this HTML anywhere else (no [innerHTML]).
 */
@Component({
  selector: 'mc-template-preview',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div [class]="'mx-auto overflow-hidden rounded-lg border border-border bg-white ' + (device() === 'mobile' ? 'max-w-[375px]' : 'w-full')">
      <iframe sandbox="" [srcdoc]="safeHtml()" title="Mail preview" [style.height.px]="height()" class="block w-full border-0 bg-white"></iframe>
    </div>
  `,
})
export class TemplatePreviewComponent {
  private readonly sanitizer = inject(DomSanitizer);
  readonly html = input.required<string>();
  readonly device = input<'desktop' | 'mobile'>('desktop');
  readonly height = input(460);

  protected readonly safeHtml = computed<SafeHtml>(() =>
    // See the class comment: sandboxed, static attribute, scripts never run.
    this.sanitizer.bypassSecurityTrustHtml(
      '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
        '<style>body{margin:16px;font-family:Arial,Helvetica,sans-serif;color:#0f172a;background:#fff}img{max-width:100%}</style>' +
        '</head><body>' +
        this.html() +
        '</body></html>',
    ),
  );
}
