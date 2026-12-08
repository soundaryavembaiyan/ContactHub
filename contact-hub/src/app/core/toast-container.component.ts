import { Component, inject } from '@angular/core';
import { ToastService } from './toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div class="stack" aria-live="polite" aria-atomic="false">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class]="t.type" role="status">
          <span>{{ t.text }}</span>
          <button type="button" aria-label="Dismiss" (click)="toast.dismiss(t.id)">×</button>
        </div>
      }
    </div>
  `,
  styles: [`
    .stack { position:fixed; right:16px; bottom:16px; display:flex; flex-direction:column; gap:8px; z-index:100;
      max-width:min(380px, calc(100vw - 32px)); }
    .toast { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:12px 14px;
      border-radius:10px; color:#fff; box-shadow:0 8px 24px rgba(0,0,0,.18); animation:in .2s ease-out; }
    .toast.success { background:var(--success); }
    .toast.error { background:var(--danger); }
    .toast.info { background:#3b3f5c; }
    button { background:none; border:0; color:inherit; font-size:20px; line-height:1; padding:0 4px; }
    @keyframes in { from { transform:translateY(8px); opacity:0; } }
  `],
})
export class ToastContainerComponent {
  readonly toast = inject(ToastService);
}
