import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/toast.service';

interface UrlField { key: 'image' | 'video' | 'document'; label: string; help: string; }
interface PayloadField { key: string; label: string; max: number | null; info: boolean; }

@Component({
  selector: 'app-compose-message',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './compose-message.component.html',
  styleUrl: './compose-message.component.scss',
})
export class ComposeMessageComponent {
  private readonly toast = inject(ToastService);

  readonly meta = [
    { label: 'Template Name', value: 'Diwali Sale' },
    { label: 'Template ID', value: '5798525851493' },
    { label: 'Message Type', value: 'Text and Rich Media' },
    { label: 'Language', value: 'English' },
  ];

  readonly urlFields: UrlField[] = [
    { key: 'image', label: 'Image URL', help: 'Link to supported file format: .jpg, .jpeg, .png up to 5MB. Image may be cropped on certain devices. Recommended resolution: 1125 x 600 px.' },
    { key: 'video', label: 'Video URL', help: 'Link to supported file format: MP4 up to 16 MB . Video may be cropped on certain devices. Recommended resolution: 1125 x 600 px.' },
    { key: 'document', label: 'Document URL', help: 'Link to supported file format: PDF up to 100MB.' },
  ];

  readonly payloadFields: PayloadField[] = [
    { key: 'yes', label: '"Yes" button payload', max: 128, info: true },
    { key: 'no', label: '"No" button payload', max: 128, info: true },
    { key: 'unsub', label: '"Unsubscribe!" button payload', max: 128, info: true },
    { key: 'visit', label: '"Visit website" URL parameter', max: null, info: true },
  ];

  readonly standardAttrs = ['First Name', 'Last Name', 'Address', 'City', 'Country', 'Gender'];
  readonly customAttrs = ['Order ID', 'Coupon Code', 'Store Name'];

  readonly values = signal<Record<string, string>>({});
  readonly lat = signal('0');
  readonly lng = signal('0');

  // variable-picker popover
  readonly pickerFor = signal<string | null>(null);
  readonly pickerTab = signal<'standard' | 'custom'>('standard');
  readonly pickerSearch = signal('');
  readonly pickerItems = computed(() => {
    const base = this.pickerTab() === 'standard' ? this.standardAttrs : this.customAttrs;
    const q = this.pickerSearch().trim().toLowerCase();
    return q ? base.filter((a) => a.toLowerCase().includes(q)) : base;
  });

  readonly latError = computed(() => this.rangeError(this.lat(), -90, 90, 'Latitude'));
  readonly lngError = computed(() => this.rangeError(this.lng(), -180, 180, 'Longitude'));

  varLabel(n: number): string { return `Variable {{${n}}}`; }

  get(key: string): string { return this.values()[key] ?? ''; }
  set(key: string, v: string): void { this.values.update((s) => ({ ...s, [key]: v })); }

  togglePicker(key: string, ev: Event): void {
    ev.stopPropagation();
    this.pickerSearch.set('');
    this.pickerTab.set('standard');
    this.pickerFor.set(this.pickerFor() === key ? null : key);
  }

  insert(attr: string): void {
    const key = this.pickerFor();
    if (!key) return;
    this.set(key, `${this.get(key)}{{${attr}}}`);
    this.pickerFor.set(null);
  }

  @HostListener('document:click') closePicker(): void { this.pickerFor.set(null); }
  @HostListener('document:keydown.escape') onEsc(): void { this.pickerFor.set(null); }

  cancel(): void {
    this.values.set({}); this.lat.set('0'); this.lng.set('0');
    this.toast.info('Changes discarded.');
  }

  done(): void {
    if (this.latError() || this.lngError()) {
      this.toast.error('Please fix the location values first.');
      return;
    }
    this.toast.success('Message composed.');
  }

  private rangeError(v: string, min: number, max: number, label: string): string {
    if (v.trim() === '') return `${label} is required.`;
    const n = Number(v);
    if (Number.isNaN(n)) return `${label} must be a number.`;
    return n < min || n > max ? `${label} must be between ${min} and ${max}.` : '';
  }
}
