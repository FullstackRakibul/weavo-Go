export interface Employee {
  id: string;
  name: string;
  designation: string;
  department: string;
  email: string;
  phone: string;
  joiningDate: Date;
  status: 'Active' | 'Inactive' | 'On Leave';
  avatar?: string;
}
