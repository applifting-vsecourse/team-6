// Imported first by billing.e2e-spec.ts: Config reads the environment before any test hook runs.
// Test values only: nothing reaches Stripe, the webhook signature is checked locally.
export const STRIPE_ENV = {
  STRIPE_SECRET_KEY: 'sk_test_kvintet_integration',
  STRIPE_WEBHOOK_SECRET: 'whsec_kvintet_integration',
  STRIPE_PRICE_ID: 'price_kvintet_monthly',
};

Object.assign(process.env, STRIPE_ENV);
