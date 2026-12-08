/** Exact request-body shape required by the assignment (POST / PUT). */
export interface ContactPayload {
  createdAt: string; // yyyy-MM-dd
  first_name: string;
  last_name: string;
  emailId: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  mobilenumber: number;
  pan_no: string;
  adhaar_no: string;
  status: boolean;
}

/** What the API returns: the payload plus the generated id. */
export interface Contact extends ContactPayload {
  id: string;
}
