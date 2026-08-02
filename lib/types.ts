export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED";

export interface Approval {
  approval_id: string;
  status: ApprovalStatus;
  resource: string;
  amount_usd: string;
  justification: string;
  created_at: string;
  expires_at: string;
  decision: ApprovalStatus | null;
  reason?: string;
  decided_at?: string;
}

export interface Decision {
  id: string;
  product_id: string;
  order_id: string | null;
  outcome: string;
  justification: string;
  created_at: string;
  has_embedding: boolean;
}
