// Shared types and utilities

export type SubscriptionStatus =
  | 'active'
  | 'trialing'
  | 'past_due'
  | 'canceled'
  | 'incomplete'
  | 'incomplete_expired'
  | 'unpaid';

export type Plan = 'free' | 'pro' | 'enterprise';

export interface Profile {
  user_id: string;
  display_name: string | null;
  plan: Plan;
  created_at: string;
  updated_at: string;
}

export interface Subscription {
  user_id: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  status: SubscriptionStatus | null;
  current_period_end: string | null;
  created_at: string;
  updated_at: string;
}

export interface UsageCredits {
  user_id: string;
  credits: number;
  created_at: string;
  updated_at: string;
}

// Utility functions
export const isActiveSubscription = (status: SubscriptionStatus | null): boolean => {
  return status === 'active' || status === 'trialing';
};

export const formatCredits = (credits: number): string => {
  return credits.toLocaleString();
};

export const formatDate = (date: string): string => {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};
