import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { LucideAngularModule, Plus, Trash2 } from 'lucide-angular';
import { TEMPLATE_VAR_TYPES, TemplateContent, TemplateVarType, TemplateVariable } from '../data/mail-console.models';
import { undeclaredNames } from '../lib/mail-template-render';
import { UI } from './mc-ui';
import { PLACEHOLDER, SYNTAX_HELP } from './samples';
import { SegmentOption, SegmentedComponent } from './segmented.component';

/** Subject, then HTML | Text | Variables. Emits a new content object on every edit. */
@Component({
  selector: 'mc-template-editor',
  standalone: true,
  imports: [LucideAngularModule, SegmentedComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-4">
      <div>
        <label for="mc-t-subject" [class]="ui.label">Subject</label>
        <input
          id="mc-t-subject"
          type="text"
          autocomplete="off"
          [class]="ui.input"
          [value]="content().subject"
          [readOnly]="readOnly()"
          (input)="patch({ subject: value($event) })"
        />
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2">
        <mc-segmented label="Edit" [options]="tabs()" [(value)]="tab" />
        <details class="text-xs text-muted-foreground">
          <summary class="cursor-pointer select-none hover:text-foreground">Syntax</summary>
          <dl class="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
            @for (s of syntax; track s.code) {
              <dt class="font-mono text-foreground">{{ s.code }}</dt>
              <dd>{{ s.meaning }}</dd>
            }
          </dl>
        </details>
      </div>

      @switch (tab()) {
        @case ('html') {
          <div>
            <label for="mc-t-html" class="sr-only">HTML body</label>
            <textarea
              id="mc-t-html"
              rows="18"
              spellcheck="false"
              [class]="ui.inputMono + ' leading-relaxed'"
              [value]="content().html"
              [readOnly]="readOnly()"
              (input)="patch({ html: value($event) })"
            ></textarea>
          </div>
        }
        @case ('text') {
          <div>
            <label for="mc-t-text" [class]="ui.label">Plain-text version</label>
            <textarea
              id="mc-t-text"
              rows="16"
              spellcheck="false"
              [class]="ui.inputMono + ' leading-relaxed'"
              [value]="content().text"
              [readOnly]="readOnly()"
              (input)="patch({ text: value($event) })"
            ></textarea>
          </div>
        }
        @case ('vars') {
          <div class="space-y-3">
            @if (missing().length && !readOnly()) {
              <div [class]="ui.noteWarn + ' items-center justify-between'">
                <span>Used but not declared: <span class="font-mono">{{ missing().join(', ') }}</span></span>
                <button type="button" [class]="ui.btnSoft + ' ' + ui.btnSmall" (click)="declareMissing()">Declare</button>
              </div>
            }
            <div class="overflow-x-auto rounded-lg border border-border">
              <table class="w-full min-w-[560px] border-collapse text-xs">
                <thead class="border-b border-border bg-muted/50">
                  <tr>
                    <th scope="col" [class]="ui.th">Name</th>
                    <th scope="col" [class]="ui.th">Type</th>
                    <th scope="col" [class]="ui.th">Required</th>
                    <th scope="col" [class]="ui.th">Sample</th>
                    <th scope="col" [class]="ui.th"><span class="sr-only">Remove</span></th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-border">
                  @for (v of content().variables; track $index; let i = $index) {
                    <tr>
                      <td class="px-2 py-2">
                        <input type="text" autocomplete="off" spellcheck="false" [class]="ui.inputMono" [value]="v.name"
                          [readOnly]="readOnly()" [attr.aria-label]="'Variable ' + (i + 1) + ' name'"
                          [placeholder]="ph.varName" (input)="setVar(i, { name: value($event).trim() })" />
                      </td>
                      <td class="px-2 py-2">
                        <select [class]="ui.input" [disabled]="readOnly()"
                          [attr.aria-label]="'Type of ' + (v.name || 'variable ' + (i + 1))" (change)="setVar(i, { type: asType(value($event)) })">
                          @for (t of types; track t) {
                            <option [value]="t" [selected]="v.type === t">{{ t }}</option>
                          }
                        </select>
                      </td>
                      <td class="px-2 py-2 text-center">
                        <input type="checkbox" [class]="ui.checkbox" [checked]="v.required" [disabled]="readOnly()"
                          [attr.aria-label]="(v.name || 'Variable ' + (i + 1)) + ' is required'"
                          (change)="setVar(i, { required: checked($event) })" />
                      </td>
                      <td class="px-2 py-2">
                        <input type="text" autocomplete="off" spellcheck="false" [class]="ui.inputMono" [value]="v.sample"
                          [readOnly]="readOnly()" [attr.aria-label]="'Sample for ' + (v.name || 'variable ' + (i + 1))"
                          [placeholder]="v.type === 'list' ? ph.list : v.type === 'date' ? ph.date : ''"
                          (input)="setVar(i, { sample: value($event) })" />
                      </td>
                      <td class="px-2 py-2 text-right">
                        @if (!readOnly()) {
                          <button type="button" [class]="ui.iconBtn + ' hover:text-red-600'" [attr.aria-label]="'Remove ' + (v.name || 'variable ' + (i + 1))" (click)="removeVar(i)">
                            <lucide-icon [img]="TrashIcon" class="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        }
                      </td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="5" class="px-4 py-3 text-muted-foreground">No variables.</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            @if (!readOnly()) {
              <button type="button" [class]="ui.btnSoft" (click)="addVar()">
                <lucide-icon [img]="PlusIcon" class="h-3.5 w-3.5" aria-hidden="true" />
                Add variable
              </button>
            }
            <p class="text-xs text-muted-foreground">
              Samples drive the preview. A list sample is a JSON array, e.g. <span class="font-mono">{{ ph.list }}</span>.
            </p>
          </div>
        }
      }
    </div>
  `,
})
export class TemplateEditorComponent {
  readonly content = input.required<TemplateContent>();
  readonly readOnly = input(false);
  readonly contentChange = output<TemplateContent>();

  protected readonly ui = UI;
  protected readonly ph = PLACEHOLDER;
  protected readonly syntax = SYNTAX_HELP;
  protected readonly types = TEMPLATE_VAR_TYPES;
  protected readonly PlusIcon = Plus;
  protected readonly TrashIcon = Trash2;
  protected readonly tab = signal<string>('html');
  protected readonly tabs = computed<SegmentOption[]>(() => [
    { id: 'html', label: 'HTML' },
    { id: 'text', label: 'Text' },
    { id: 'vars', label: `Variables · ${this.content().variables.length}` },
  ]);
  protected readonly missing = computed(() => undeclaredNames(this.content()));

  protected value(e: Event): string {
    return (e.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement).value;
  }

  protected checked(e: Event): boolean {
    return (e.target as HTMLInputElement).checked;
  }

  protected asType(v: string): TemplateVarType {
    return (TEMPLATE_VAR_TYPES as readonly string[]).includes(v) ? (v as TemplateVarType) : 'string';
  }

  protected patch(p: Partial<TemplateContent>): void {
    if (this.readOnly()) return;
    this.contentChange.emit({ ...this.content(), ...p });
  }

  protected setVar(i: number, p: Partial<TemplateVariable>): void {
    this.patch({ variables: this.content().variables.map((v, j) => (j === i ? { ...v, ...p } : v)) });
  }

  protected addVar(): void {
    this.patch({ variables: [...this.content().variables, { name: '', type: 'string', required: false, sample: '' }] });
  }

  protected removeVar(i: number): void {
    this.patch({ variables: this.content().variables.filter((_, j) => j !== i) });
  }

  protected declareMissing(): void {
    const added = this.missing().map<TemplateVariable>((name) => ({ name, type: 'string', required: true, sample: '' }));
    this.patch({ variables: [...this.content().variables, ...added] });
  }
}
