export interface DirectoryUser {
  id: string;
  username: string;
  display_name: string;
  employee_id: string;
  role: string | null;
  initials: string;
  email: string | null;
  department: string | null;
  is_active: boolean;
}

export interface SessionProfile {
  id: string;
  username: string;
  display_name: string;
  employee_id: string;
  role: string;
  initials: string;
  email: string | null;
  department: string | null;
}
