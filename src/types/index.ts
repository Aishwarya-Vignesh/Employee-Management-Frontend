export interface User { _id: string; name: string; email: string; role: 'admin' | 'hr' | 'employee'; }
export interface Department { _id: string; name: string; description?: string; isActive: boolean; employeeCount?: number; createdAt: string; }
export interface Employee {
  _id: string; employeeCode: string; userId: any; departmentId: any;
  firstName: string; lastName: string; email: string; phone?: string;
  designation?: string; salary: number; address?: string; city?: string;
  gender?: string; dateOfBirth?: string; joinDate: string;
  status: 'active' | 'inactive' | 'terminated'; createdAt: string;
}
export interface Attendance {
  _id: string; employeeId: any; date: string; checkIn?: string;
  checkOut?: string; workingHours: number;
  status: 'present' | 'absent' | 'half-day' | 'late' | 'on-leave'; remarks?: string;
}
export interface Leave {
  _id: string; employeeId: any; leaveType: string; fromDate: string;
  toDate: string; totalDays: number; reason: string;
  status: 'pending' | 'approved' | 'rejected'; approvedBy?: any; approverRemarks?: string; createdAt: string;
}
export interface Payroll {
  _id: string; employeeId: any; month: number; year: number;
  basicSalary: number; hra: number; allowances: number;
  providentFund: number; tax: number; otherDeductions: number;
  netSalary: number; workingDays: number; presentDays: number;
  status: 'draft' | 'paid'; paidDate?: string; createdAt: string;
}
