import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Builds a validator from a regex; empty values are left to Validators.required. */
const pattern = (re: RegExp, key: string): ValidatorFn => (c: AbstractControl): ValidationErrors | null => {
  const v = (c.value ?? '').toString();
  return v === '' || re.test(v) ? null : { [key]: true };
};

/** Letters, spaces, apostrophes and hyphens only (2–40 chars handled by min/maxLength). */
export const nameChars = pattern(/^[A-Za-z][A-Za-z '\-]*$/, 'nameChars');

/** Indian mobile number: 10 digits, starting with 6–9. */
export const indianMobile = pattern(/^[6-9]\d{9}$/, 'mobile');

/** PAN: 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F). */
export const panFormat = pattern(/^[A-Z]{5}[0-9]{4}[A-Z]$/, 'pan');

/** Aadhaar: 12 digits, first digit 2–9. */
export const aadhaarFormat = pattern(/^[2-9]\d{11}$/, 'aadhaar');

/** Stricter email than Angular's default (requires a dot in the domain). */
export const emailStrict = pattern(/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/, 'emailFormat');

/** Date must not be in the future. */
export const notFuture: ValidatorFn = (c) => {
  if (!c.value) return null;
  return new Date(c.value) > new Date() ? { future: true } : null;
};

/** Maps a control's errors to a user-friendly message. */
export function messageFor(label: string, errors: ValidationErrors | null): string {
  if (!errors) return '';
  if (errors['required']) return `${label} is required.`;
  if (errors['minlength']) return `${label} must be at least ${errors['minlength'].requiredLength} characters.`;
  if (errors['maxlength']) return `${label} must be at most ${errors['maxlength'].requiredLength} characters.`;
  if (errors['min']) return `${label} must be at least ${errors['min'].min}.`;
  if (errors['max']) return `${label} must be at most ${errors['max'].max}.`;
  if (errors['nameChars']) return `${label} can only contain letters, spaces, ' and -.`;
  if (errors['emailFormat'] || errors['email']) return 'Enter a valid email address, e.g. name@example.com.';
  if (errors['mobile']) return 'Enter a valid 10-digit mobile number starting with 6, 7, 8 or 9.';
  if (errors['pan']) return 'PAN must be 10 characters: 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F).';
  if (errors['aadhaar']) return 'Aadhaar must be 12 digits and cannot start with 0 or 1.';
  if (errors['future']) return `${label} cannot be in the future.`;
  return `${label} is invalid.`;
}
