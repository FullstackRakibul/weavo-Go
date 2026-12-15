import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom, map } from 'rxjs';
import { CheckCircle2, Copy, History, Lock, LucideAngularModule, Plus, Send, Server, X } from 'lucide-angular';
import { AuthService } from '../../../../core/auth/services/auth.service';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { MailAdminService } from '../../data/mail-admin.service';
import { MailConsoleStore } from '../../data/mail-console.store';
import { MailTemplate, MailTemplateSummary, TemplateContent, TemplateVersion } from '../../data/mail-console.models';
import { describeAdminError, toProblem } from '../../data/mail-problems';
import { checkTemplate, renderMail, sampleData, templateKeyError } from '../../lib/mail-template-render';
import { MailDialog } from '../../ui/confirm-dialog';
import { MailFeedback } from '../../ui/feedback';
import { UI, ago } from '../../ui/mc-ui';
import { PLACEHOLDER } from '../../ui/samples';
import { SegmentOption, SegmentedComponent } from '../../ui/segmented.component';
import { McLoadErrorComponent, McSkeletonComponent } from '../../ui/states';
import { TemplateEditorComponent } from '../../ui/template-editor.component';
import { TemplatePreviewComponent } from '../../ui/template-preview.component';
import { LeaveAware } from './templates-leave.guard';

const SAVE_DEBOUNCE_MS = 800;

type SaveState = 'saved' | 'pending' | 'saving' | 'failed';

interface Working {
  key: string;
  name: string;
  description: string;
  content: TemplateContent;
}

interface CreateDraft {
  /** null = new template; a key = clone of that template. */
  from: string | null;
  key: string;
  name: string;
  description: string;
}

interface ServerRender {
  subject: string;
  html: string;
  differs: boolean;
  /** Content the render was made for; stale once the editor changes. */
  forContent: string;
}

const EMPTY: TemplateContent = { subject: '', html: '', text: '', variables: [] };

@Component({
  selector: 'app-mail-templates-page',
  standalone: true,
  imports: [
    LucideAngularModule,
    SegmentedComponent,
    TemplateEditorComponent,
    TemplatePreviewComponent,
    McSkeletonComponent,
    McLoadErrorComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './templates-page.component.html',
  host: { '(window:beforeunload)': 'onBeforeUnload($event)' },
})
export class TemplatesPageComponent implements OnInit, OnDestroy, LeaveAware {
  protected readonly store = inject(MailConsoleStore);
  private readonly admin = inject(MailAdminService);
  private readonly dialog = inject(MailDialog);
  private readonly feedback = inject(MailFeedback);
  private readonly pageHeader = inject(PageHeaderService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly ui = UI;
  protected readonly ago = ago;
  protected readonly ph = PLACEHOLDER;
  protected readonly Icons = { lock: Lock, copy: Copy, send: Send, plus: Plus, ok: CheckCircle2, server: Server, history: History, close: X };
  protected readonly devices: SegmentOption[] = [
    { id: 'desktop', label: 'Desktop' },
    { id: 'mobile', label: 'Mobile' },
  ];
  protected readonly device = signal<string>('desktop');

  private readonly createKeyInput = viewChild<ElementRef<HTMLInputElement>>('createKey');

  // ── Selection (template key may be in the URL) ─────────────────
  protected readonly selectedKey = toSignal(this.route.queryParamMap.pipe(map((p) => p.get('key'))), {
    initialValue: null,
  });
  protected readonly groups = computed(() => {
    const list = this.store.templates().data;
    return {
      fixed: list.filter((t) => t.fixed),
      custom: list.filter((t) => !t.fixed),
    };
  });
  protected readonly detail = computed<MailTemplate | null>(() => {
    const key = this.selectedKey();
    return key ? (this.store.templateDetails()[key] ?? null) : null;
  });
  protected readonly detailError = signal<string | null>(null);

  // ── Working copy and draft saving ──────────────────────────────
  protected readonly working = signal<Working | null>(null);
  protected readonly saveState = signal<SaveState>('saved');
  protected readonly saveError = signal<string | null>(null);
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private inFlight: Promise<boolean> | null = null;
  private changedDuringSave = false;

  protected readonly readOnly = computed(() => this.detail()?.fixed ?? true);
  protected readonly content = computed(() => this.working()?.content ?? EMPTY);
  protected readonly issues = computed(() => checkTemplate(this.content()));
  protected readonly errors = computed(() => this.issues().filter((i) => i.severity === 'error'));
  protected readonly notes = computed(() => this.issues().filter((i) => i.severity === 'note'));
  protected readonly publishing = signal(false);
  protected readonly nextVersion = computed(() => (this.detail()?.publishedVersion ?? 0) + 1);
  protected readonly hasDraft = computed(() => {
    const d = this.detail();
    return !!d && (d.draft !== null || this.saveState() !== 'saved');
  });
  protected readonly canPublish = computed(
    () => !this.readOnly() && this.hasDraft() && !this.errors().length && !this.publishing() && this.saveState() !== 'failed',
  );

  // ── Preview ────────────────────────────────────────────────────
  protected readonly myEmail = computed(() => this.auth.currentUser()?.email ?? '');
  protected readonly local = computed(() => {
    const c = this.content();
    const samples = sampleData(c.variables);
    return renderMail(c, samples.data);
  });
  protected readonly serverRender = signal<ServerRender | null>(null);
  protected readonly checkingServer = signal(false);
  protected readonly serverError = signal<string | null>(null);
  /** The server's output when it has been fetched for exactly this content. */
  protected readonly shownRender = computed(() => {
    const s = this.serverRender();
    const fresh = s && s.forContent === JSON.stringify(this.content());
    return fresh && s.differs ? { subject: s.subject, html: s.html, fromServer: true } : { ...this.local(), fromServer: false };
  });
  protected readonly serverFresh = computed(() => {
    const s = this.serverRender();
    return !!s && s.forContent === JSON.stringify(this.content());
  });

  // ── Create / clone ─────────────────────────────────────────────
  protected readonly create = signal<CreateDraft | null>(null);
  protected readonly creating = signal(false);
  protected readonly createError = signal<string | null>(null);
  protected readonly createKeyError = computed(() => {
    const c = this.create();
    return c && c.key ? templateKeyError(c.key) : null;
  });

  constructor() {
    // Pick the first template when none is selected.
    effect(() => {
      const list = this.store.templates().data;
      const key = this.selectedKey();
      if (!key && list.length) untracked(() => this.navigateTo(list[0].key, true));
    });

    // Load the selected template and build its working copy.
    effect(() => {
      const key = this.selectedKey();
      if (!key) return;
      untracked(() => void this.open(key));
    });

    // Header action.
    effect(() => {
      untracked(() =>
        this.pageHeader.setHeader({
          buttons: [{ label: 'New template', icon: Plus, variant: 'primary', action: () => this.startCreate(null) }],
        }),
      );
    });
  }

  ngOnInit(): void {
    void this.store.loadTemplates();
    void this.store.loadProfiles();
  }

  ngOnDestroy(): void {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.pageHeader.clearHeader();
  }

  // ── Navigation guards ──────────────────────────────────────────

  /** Called by the route's canDeactivate guard. */
  async confirmLeave(): Promise<boolean> {
    if (await this.flush()) return true;
    return this.dialog.confirm({
      title: 'Draft not saved',
      message: 'Your latest changes could not be saved. Leave anyway and lose them?',
      confirmLabel: 'Leave without saving',
      cancelLabel: 'Stay',
      tone: 'danger',
    });
  }

  protected onBeforeUnload(e: BeforeUnloadEvent): void {
    if (this.saveState() !== 'saved') e.preventDefault();
  }

  protected async select(key: string): Promise<void> {
    if (key === this.selectedKey()) return;
    if (!(await this.confirmLeave())) return;
    this.navigateTo(key, false);
  }

  private navigateTo(key: string, replace: boolean): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { key },
      queryParamsHandling: 'merge',
      replaceUrl: replace,
    });
  }

  private async open(key: string): Promise<void> {
    this.detailError.set(null);
    this.serverRender.set(null);
    this.serverError.set(null);
    if (this.working()?.key !== key) this.working.set(null);
    try {
      const t = await this.store.loadTemplate(key);
      if (this.selectedKey() !== key) return;
      this.setWorking(t);
    } catch (e) {
      if (this.selectedKey() === key) this.detailError.set(e instanceof Error ? e.message : 'Could not load the template.');
    }
  }

  protected retryDetail(): void {
    const key = this.selectedKey();
    if (key) void this.store.loadTemplate(key, true).then((t) => this.setWorking(t), (e: unknown) => this.detailError.set(String(e instanceof Error ? e.message : e)));
  }

  private setWorking(t: MailTemplate): void {
    this.working.set({
      key: t.key,
      name: t.name,
      description: t.description,
      content: structuredClone(t.draft ?? t.published ?? EMPTY),
    });
    this.saveState.set('saved');
    this.saveError.set(null);
  }

  // ── Editing and saving ─────────────────────────────────────────

  protected onContent(content: TemplateContent): void {
    this.working.update((w) => (w ? { ...w, content } : w));
    this.scheduleSave();
  }

  protected onMeta(field: 'name' | 'description', event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.working.update((w) => (w ? { ...w, [field]: value } : w));
    this.scheduleSave();
  }

  private scheduleSave(): void {
    if (this.readOnly()) return;
    this.saveState.set('pending');
    if (this.inFlight) this.changedDuringSave = true;
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => void this.saveNow(), SAVE_DEBOUNCE_MS);
  }

  /** One save at a time; a change made during a save triggers one more. */
  private saveNow(): Promise<boolean> {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    if (this.inFlight) {
      // The running chain saves once more when it ends, and resolves with that result.
      this.changedDuringSave = true;
      return this.inFlight;
    }
    const w = this.working();
    if (!w || this.readOnly()) return Promise.resolve(true);
    this.changedDuringSave = false;
    this.saveState.set('saving');
    const chain = this.saveDraft(w).then((ok): Promise<boolean> | boolean => {
      this.inFlight = null;
      if (ok && this.changedDuringSave) return this.saveNow();
      this.saveState.set(ok ? 'saved' : 'failed');
      return ok;
    });
    this.inFlight = chain;
    return chain;
  }

  private async saveDraft(w: Working): Promise<boolean> {
    try {
      const saved = await firstValueFrom(
        this.admin.saveDraft(w.key, { name: w.name.trim() || w.key, description: w.description, ...w.content }),
      );
      this.store.putTemplate(saved);
      this.saveError.set(null);
      return true;
    } catch (e) {
      // The editor keeps the text; the status line says "Not saved".
      this.saveError.set(describeAdminError(e));
      return false;
    }
  }

  /** Saves any waiting change now. Resolves false if that save failed. */
  private async flush(): Promise<boolean> {
    if (this.saveState() === 'saved' && !this.inFlight) return true;
    return this.saveNow();
  }

  protected retrySave(): void {
    void this.saveNow();
  }

  // ── Publish, history, test ─────────────────────────────────────

  protected async publish(): Promise<void> {
    const d = this.detail();
    if (!d || !this.canPublish()) return;
    this.publishing.set(true);
    try {
      if (!(await this.flush())) {
        this.feedback.toast('Draft not saved, so nothing was published.', 'error');
        return;
      }
      const t = await firstValueFrom(this.admin.publish(d.key));
      this.store.putTemplate(t);
      this.setWorking(t);
      this.feedback.toast(`Published ${t.key} v${t.publishedVersion}`);
    } catch (e) {
      const p = e instanceof Error ? null : toProblem((e as { error?: unknown }).error);
      const lines = p?.errors ? Object.values(p.errors).flat() : [];
      this.feedback.toast(lines.length ? `Not published: ${lines[0]}` : describeAdminError(e), 'error');
    } finally {
      this.publishing.set(false);
    }
  }

  protected async loadVersion(v: TemplateVersion): Promise<void> {
    const d = this.detail();
    if (!d || !v.content || this.readOnly()) return;
    if (d.draft !== null || this.saveState() !== 'saved') {
      const ok = await this.dialog.confirm({
        title: `Replace the draft with v${v.version}?`,
        message: 'The current draft is overwritten. Published versions are not changed.',
        confirmLabel: `Load v${v.version}`,
      });
      if (!ok) return;
    }
    this.onContent(structuredClone(v.content));
    this.feedback.toast(`v${v.version} loaded into the draft`);
  }

  /** Gap 4: no "send test" route, so open the API console with this template and my address. */
  protected async sendTestToMe(): Promise<void> {
    const d = this.detail();
    if (!d) return;
    if (!(await this.confirmLeave())) return;
    this.store.prepareTemplateTest(d, this.myEmail());
    await this.router.navigate(['../console'], { relativeTo: this.route });
  }

  protected async checkOnServer(): Promise<void> {
    const d = this.detail();
    if (!d) return;
    const c = this.content();
    const forContent = JSON.stringify(c);
    this.checkingServer.set(true);
    this.serverError.set(null);
    try {
      const data = sampleData(c.variables).data;
      const res = await firstValueFrom(this.admin.render(d.key, { subject: c.subject, html: c.html, text: c.text, data }));
      const local = this.local();
      const differs = res.html !== local.html || res.subject !== local.subject;
      this.serverRender.set({ subject: res.subject, html: res.html, differs, forContent });
    } catch (e) {
      this.serverError.set(describeAdminError(e));
    } finally {
      this.checkingServer.set(false);
    }
  }

  // ── Create and clone ───────────────────────────────────────────

  protected startCreate(from: MailTemplate | null): void {
    this.create.set(
      from
        ? {
            from: from.key,
            key: suggestKey(from.key, this.store.templates().data),
            name: `Copy of ${from.name}`,
            description: from.description,
          }
        : { from: null, key: '', name: '', description: '' },
    );
    this.createError.set(null);
    queueMicrotask(() => this.createKeyInput()?.nativeElement.focus());
  }

  protected setCreate(field: 'key' | 'name' | 'description', event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.create.update((c) => (c ? { ...c, [field]: field === 'key' ? value.trim().toLowerCase() : value } : c));
  }

  protected async submitCreate(): Promise<void> {
    const c = this.create();
    if (!c || this.creating()) return;
    const keyErr = templateKeyError(c.key);
    if (keyErr || !c.name.trim()) {
      this.createError.set(keyErr ?? 'Name is required.');
      return;
    }
    if (!(await this.flush())) {
      this.createError.set('The open draft could not be saved. Fix that first.');
      return;
    }
    this.creating.set(true);
    this.createError.set(null);
    const body = { key: c.key, name: c.name.trim(), description: c.description.trim() };
    try {
      const t = await firstValueFrom(c.from ? this.admin.cloneTemplate(c.from, body) : this.admin.createTemplate(body));
      this.store.putTemplate(t);
      this.create.set(null);
      this.navigateTo(t.key, false);
      this.feedback.toast(c.from ? `Cloned to ${t.key}` : `${t.key} created`);
    } catch (e) {
      const p = toProblem((e as { error?: unknown }).error);
      const first = p?.errors ? Object.values(p.errors).flat()[0] : undefined;
      this.createError.set(first ?? describeAdminError(e));
    } finally {
      this.creating.set(false);
    }
  }

  // ── View helpers ───────────────────────────────────────────────

  protected rowMeta(t: MailTemplateSummary): string {
    const parts = [t.key];
    parts.push(t.publishedVersion ? `v${t.publishedVersion}` : 'unpublished');
    parts.push(`${t.variableCount} var${t.variableCount === 1 ? '' : 's'}`);
    return parts.join(' · ');
  }

  protected draftMark(t: MailTemplateSummary): string | null {
    if (!t.hasDraft) return null;
    return t.publishedVersion ? '+ draft' : 'draft';
  }

  protected saveLabel(): string {
    switch (this.saveState()) {
      case 'pending':
        return 'Not saved yet';
      case 'saving':
        return 'Saving…';
      case 'failed':
        return 'Not saved';
      default:
        return this.detail()?.draft ? 'Draft saved' : 'No changes';
    }
  }
}

function suggestKey(from: string, existing: readonly MailTemplateSummary[]): string {
  const base = from.replace(/^sys\./, 'custom.').slice(0, 34);
  let key = base === from ? `${base}-copy` : base;
  let n = 2;
  while (existing.some((t) => t.key === key)) key = `${base}-${n++}`;
  return key.slice(0, 40);
}
