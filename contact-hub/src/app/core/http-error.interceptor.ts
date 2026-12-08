import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

/** Turns raw HTTP failures into a short, human-friendly Error message. */
export const httpErrorInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      let message = 'Something went wrong. Please try again.';
      if (err.status === 0) message = 'Network error. Check your connection and try again.';
      else if (err.status === 404) message = 'That record no longer exists.';
      else if (err.status === 429) message = 'Too many requests. Please wait a moment and retry.';
      else if (err.status >= 500) message = 'The server had a problem. Please try again shortly.';
      else if (err.status >= 400) message = 'The request was rejected. Please check the details.';
      return throwError(() => new Error(message));
    }),
  );
