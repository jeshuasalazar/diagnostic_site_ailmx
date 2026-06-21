export type FunnelPhase = 'phase1_draft' | 'phase1_completed' | 'phase2_completed';

export type IndustrySector = 
  | 'consulting' 
  | 'legal' 
  | 'finance' 
  | 'software_it' 
  | 'marketing_agency' 
  | 'other_professional_services';

export interface DiagnosisSession {
  id: string;
  created_at: string;
  updated_at: string;
  session_token: string;
  current_phase: FunnelPhase;
  lead_email?: string;
  lead_name?: string;
  lead_phone?: string;
  company_name?: string;
  industry?: IndustrySector;
  qualification_score: number;
  is_qualified: boolean;
  consultant_id?: string;
  calendar_booked: boolean;
  meeting_date?: string;
}

export interface DiagnosisAnswer {
  id: string;
  session_id: string;
  step_key: string;
  question_text: string;
  selected_option: string;
  metadata?: string;
  created_at: string;
}

export interface MarketIntelligence {
  id: string;
  session_id: string;
  sources: string; // JSON string
  industry_bottlenecks: string; // JSON string
  competitors_identified?: string; // JSON string
  market_average_salaries?: string; // JSON string
  raw_agent_log?: string;
  created_at: string;
}

export interface FinancialMetrics {
  id: string;
  session_id: string;
  monthly_operational_hours: number;
  manual_process_percentage: number;
  average_hourly_salary: number;
  annual_software_spend: number;
  lead_volume_monthly: number;
  conversion_rate: number;
  created_at: string;
}

export interface ROIProjections {
  id: string;
  session_id: string;
  implementation_cost: number;
  yearly_savings_conservative: number;
  yearly_savings_expected: number;
  yearly_savings_optimistic: number;
  payback_months: number;
  five_year_net_benefit: number;
  calculated_at: string;
}
