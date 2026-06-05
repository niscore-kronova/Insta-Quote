export interface PricingMatrix {
  materials: {
    [key: string]: {
      unit: string;
      cost: number; // raw cost per unit
    };
  };
  labor_multiplier: {
    [activity: string]: number; // weight or hourly rate multiplier
  };
  machine_setup_fees: {
    [machine: string]: number; // one-time fee
  };
}

export interface SMEConfiguration {
  id: string;
  company_name: string;
  baseline_markup_percentage: number; // e.g. 35 for 35% markup
  hourly_labor_rate: number; // hourly labor cost to build
  pricing_matrix: PricingMatrix;
}

export type QuoteStatus = 'processing' | 'ready_for_review' | 'sent';

export interface QuoteRequest {
  id: string;
  sme_id: string;
  client_name: string;
  client_email: string;
  status: QuoteStatus;
  blueprint_name: string;
  blueprint_type: string;
  created_at: string;
  total_calculated_cost?: number;
  total_client_price?: number;
  extracted_dimensions?: string; // e.g., "120in x 45in x 0.25in steel plate"
  spatial_reasoning_summary?: string; // explanation from Gemini
}

export interface QuoteLineItem {
  id: string;
  quote_request_id: string;
  item_name: string;
  quantity: number;
  cost_per_unit: number; // SME's cost
  price_per_unit: number; // Client's custom marked-up price
  source_derivation_notes: string; // "Steel plate: 37.5 sq ft parsed. Material tier: Standard Steel."
}

export type IndustryType = 'metal_fabrication' | 'commercial_printing' | 'construction';
