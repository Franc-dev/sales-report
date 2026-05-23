// Legacy types used by old-style admin/rep pages
export interface User {
  id: string;
  name: string;
  username?: string;
  email: string;
  monthlyRevenueTarget?: number;
  monthlyCallsTarget?: number;
  monthlyMeetingsTarget?: number;
  isActive?: boolean;
  role?: string;
}

export interface DailyEntry {
  id: string;
  userId: string;
  date: string;
  calls?: number;
  meetings?: number;
  newLeads?: number;
  proposals?: number;
  dealsClosed?: number;
  revenue?: number;
}

export interface Deal {
  id: string;
  userId?: string;
  account: string;
  contact?: string;
  value?: number;
  dealValue?: number;
  stage: string;
  probability?: number;
  expectedCloseDate?: string;
  nextStep?: string;
}
