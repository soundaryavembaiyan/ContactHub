import { Component, OnInit, computed, inject, signal, DestroyRef, HostListener, Injectable, effect } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Contact, ContactPayload } from '../../core/contact.model';
import { ContactService } from '../../core/contact.service';
import { ToastService } from '../../core/toast.service';
import { aadhaarFormat, emailStrict, indianMobile, messageFor, nameChars, notFuture, panFormat } from '../../core/validators';
import { DOCUMENT, DatePipe } from '@angular/common';
import { ToastrService } from 'ngx-toastr';


type StatusFilter = 'all' | 'active' | 'inactive';

const LABELS: Record<string, string> = {
  createdAt: 'Created date', first_name: 'First name', last_name: 'Last name', emailId: 'Email',
  age: 'Age', gender: 'Gender', mobilenumber: 'Mobile number', pan_no: 'PAN number', adhaar_no: 'Aadhaar number',
};

@Component({
  selector: 'app-contacts',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './contacts.component.html',
  styleUrl: './contacts.component.scss',
})
export class ContactsComponent implements OnInit {
  private readonly api = inject(ContactService);
  //private readonly toast = inject(ToastService);
  private readonly fb = inject(NonNullableFormBuilder);

  // ---- list state
  readonly contacts = signal<Contact[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal<string | null>(null);
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly toastr = inject(ToastrService);
  // ---- search / filter
  readonly query = signal('');
  readonly statusFilter = signal<StatusFilter>('all');
  /** Search by name, email or phone. Every typed word must appear somewhere, so "green r" finds "Green R". */
  readonly filtered = computed(() => {
    const words = this.query().toLowerCase().split(/\s+/).filter(Boolean);
    const s = this.statusFilter();
    return this.contacts().filter((c) => {
      if (s === 'active' && !c.status) return false;
      if (s === 'inactive' && c.status) return false;
      if (!words.length) return true;
      const haystack = `${c.first_name ?? ''} ${c.last_name ?? ''} ${c.emailId ?? ''} ${c.mobilenumber ?? ''}`.toLowerCase();
      return words.every((w) => haystack.includes(w));
    });
  });

  // ---- pagination
  readonly pageSize = 10;
  readonly page = signal(1);
  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize)));
  readonly currentPage = computed(() => Math.min(this.page(), this.totalPages()));
  readonly paged = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filtered().slice(start, start + this.pageSize);
  });
  readonly rangeText = computed(() => {
    const n = this.filtered().length;
    const start = (this.currentPage() - 1) * this.pageSize + 1;
    return n ? `Showing ${start}–${Math.min(start + this.pageSize - 1, n)} of ${n}` : '';
  });
  /** Up to 5 page buttons around the current page. */
  readonly pageNumbers = computed(() => {
    const total = this.totalPages();
    const from = Math.max(1, Math.min(this.currentPage() - 2, total - 4));
    const to = Math.min(total, from + 4);
    return Array.from({ length: to - from + 1 }, (_, i) => from + i);
  });

  // ---- panel (create / edit)
  readonly panelOpen = signal(false);
  readonly editingId = signal<string | null>(null);
  readonly saving = signal(false);
  readonly panelLoading = signal(false);

  // ---- delete
  readonly deleteTarget = signal<Contact | null>(null);
  readonly deleting = signal(false);

  readonly today = new Date().toISOString().slice(0, 10);

  readonly form = this.fb.group({
    createdAt: [this.today, [Validators.required, notFuture]],
    first_name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(40), nameChars]],
    last_name: ['', [Validators.required, Validators.minLength(1), Validators.maxLength(40), nameChars]],
    emailId: ['', [Validators.required, Validators.maxLength(100), emailStrict]],
    age: [null as number | null, [Validators.required, Validators.min(18), Validators.max(100)]],
    gender: ['' as ContactPayload['gender'] | '', [Validators.required]],
    mobilenumber: ['', [Validators.required, indianMobile]],
    pan_no: ['', [Validators.required, panFormat]],
    adhaar_no: ['', [Validators.required, aadhaarFormat]],
    status: [true],
  });
  // ---- kebab menu + view dialog
  readonly menuId = signal<string | null>(null);
  readonly viewTarget = signal<Contact | null>(null);
  readonly viewLoading = signal(false);

  constructor() {
    // Freeze the page behind any open dialog (the form, the delete confirmation or the view dialog).
    effect(() => {
      const open = this.panelOpen() || this.deleteTarget() !== null || this.viewTarget() !== null;   // <-- added viewTarget
      this.doc.body.style.overflow = open ? 'hidden' : '';
    });
    // Make sure scrolling comes back if the user leaves this page.
    this.destroyRef.onDestroy(() => (this.doc.body.style.overflow = ''));
  }

  ngOnInit(): void {
    //this.toastr.success('Intialized ToastrService');
    this.load();
  }

  // ---------- READ (all)
  // load(): void {
  //   this.loading.set(true);
  //   this.loadError.set(null);
  //   this.api.getAll().subscribe({
  //     next: (list) => { this.contacts.set(list); this.loading.set(false); },
  //     error: (e: Error) => { this.loadError.set(e.message); this.loading.set(false); },
  //   });
  // }
  load() {
    this.loading.set(true);
    this.loadError.set(null);

    this.api.getAll().subscribe({
      next: (list) => {
        const sortedList = [...list].sort(
          (a, b) => Number(b.id) - Number(a.id)
        ); // getting added contacts at top of the list

        this.contacts.set(sortedList);
        this.loading.set(false);
      },
      error: (e: Error) => {
        this.loadError.set(e.message);
        this.loading.set(false);
      },
    });
  }


  // ---------- kebab menu
  toggleMenu(id: string, e: Event): void {
    e.stopPropagation();
    this.menuId.update((cur) => (cur === id ? null : id));
  }
  closeMenu(): void { this.menuId.set(null); }

  @HostListener('document:click') onDocClick(): void { this.menuId.set(null); }
  @HostListener('document:keydown.escape') onEsc(): void {
    this.menuId.set(null);
    if (this.viewTarget()) this.closeView();
  }

  // ---------- VIEW (read-only dialog)
  openView(c: Contact): void {
    this.viewTarget.set(c);          // show what we already have immediately
    this.viewLoading.set(true);
    this.api.getById(c.id).subscribe({
      next: (fresh) => { this.viewTarget.set(fresh); this.viewLoading.set(false); },
      error: (e: Error) => {
        this.viewLoading.set(false);
        this.toastr.error(`${e.message} Showing the last loaded data.`);
      },
    });
  }
  closeView(): void { this.viewTarget.set(null); }

  editFromView(): void {
    const c = this.viewTarget();
    if (!c) return;
    this.closeView();
    this.openEdit(c);
  }

  /** 123456789012 -> 1234 5678 9012 */
  spaced(v: string | number | null | undefined): string {
    return String(v ?? '').replace(/(\d{4})(?=\d)/g, '$1 ');
  }

  // ---------- panel open/close
  openCreate(): void {
    this.editingId.set(null);
    this.form.reset({
      createdAt: this.today, first_name: '', last_name: '', emailId: '', age: null,
      gender: '', mobilenumber: '', pan_no: '', adhaar_no: '', status: true
    });
    this.panelOpen.set(true);
  }

  /** READ (one) -> fills the form so edits start from the freshest server copy. */
  openEdit(c: Contact): void {
    this.editingId.set(c.id);
    this.panelOpen.set(true);
    this.panelLoading.set(true);
    this.api.getById(c.id).subscribe({
      next: (fresh) => { this.patch(fresh); this.panelLoading.set(false); },
      error: (e: Error) => {
        this.patch(c); // fall back to the row we already have
        this.panelLoading.set(false);
        this.toastr.error(`${e.message} Showing the last loaded data.`);
      },
    });
  }

  closePanel(): void {
    if (this.saving()) return;
    this.panelOpen.set(false);
  }

  private patch(c: Contact): void {
    this.form.reset({
      createdAt: (c.createdAt ?? this.today).toString().slice(0, 10),
      first_name: c.first_name ?? '', last_name: c.last_name ?? '', emailId: c.emailId ?? '',
      age: c.age ?? null, gender: (c.gender as ContactPayload['gender']) ?? '',
      mobilenumber: String(c.mobilenumber ?? ''), pan_no: c.pan_no ?? '',
      adhaar_no: c.adhaar_no ?? '', status: !!c.status,
    });
  }

  // ---------- CREATE / UPDATE
  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toastr.error('Please fix the highlighted fields.');
      return;
    }
    const v = this.form.getRawValue();
    const body: ContactPayload = {
      createdAt: v.createdAt,
      first_name: v.first_name.trim(),
      last_name: v.last_name.trim(),
      emailId: v.emailId.trim().toLowerCase(),
      age: Number(v.age),
      gender: v.gender as ContactPayload['gender'],
      mobilenumber: Number(v.mobilenumber),
      pan_no: v.pan_no.toUpperCase(),
      adhaar_no: v.adhaar_no,
      status: v.status,
    };

    const id = this.editingId();
    this.saving.set(true);
    const req$ = id ? this.api.update(id, body) : this.api.create(body);
    req$.subscribe({
      next: (saved) => {
        this.contacts.update((list) =>
          id ? list.map((c) => (c.id === saved.id ? saved : c)) : [saved, ...list]);
        this.saving.set(false);
        this.panelOpen.set(false);
        if (!id) this.page.set(1); // new contacts are added at the top
        this.toastr.success(id ? 'Contact updated successfully.' : 'Contact created successfully.');
      },
      error: (e: Error) => {
        this.saving.set(false);
        this.toastr.error(e.message); // keep the panel open so nothing typed is lost
      },
    });
  }

  // ---------- DELETE
  askDelete(c: Contact): void { this.deleteTarget.set(c); }
  cancelDelete(): void { if (!this.deleting()) this.deleteTarget.set(null); }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.deleting.set(true);
    this.api.delete(target.id).subscribe({
      next: () => {
        this.contacts.update((list) => list.filter((c) => c.id !== target.id));
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.toastr.success('Contact deleted successfully.');
      },
      error: (e: Error) => { this.deleting.set(false); this.toastr.error(e.message); },
    });
  }

  // ---------- template helpers
  onQuery(e: Event): void { this.query.set((e.target as HTMLInputElement).value); this.page.set(1); }
  setStatus(s: StatusFilter): void { this.statusFilter.set(s); this.page.set(1); }
  clearFilters(): void { this.query.set(''); this.statusFilter.set('all'); this.page.set(1); }
  goTo(p: number): void { this.page.set(Math.min(Math.max(1, p), this.totalPages())); }

  initials(c: Contact): string {
    return `${(c.first_name || '?')[0]}${(c.last_name || '')[0] ?? ''}`.toUpperCase();
  }

  /** Uppercases PAN as the user types. */
  upperPan(e: Event): void {
    const el = e.target as HTMLInputElement;
    el.value = el.value.toUpperCase();
    this.form.controls.pan_no.setValue(el.value);
  }

  /** Keeps digit-only fields numeric. */
  digitsOnly(name: 'mobilenumber' | 'adhaar_no', e: Event): void {
    const el = e.target as HTMLInputElement;
    el.value = el.value.replace(/\D/g, '');
    this.form.controls[name].setValue(el.value);
  }

  invalid(name: keyof typeof LABELS): boolean {
    const c = this.form.get(name);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  error(name: keyof typeof LABELS): string {
    return messageFor(LABELS[name], this.form.get(name)?.errors ?? null);
  }
}