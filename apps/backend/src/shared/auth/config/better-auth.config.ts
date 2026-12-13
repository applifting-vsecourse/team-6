import { checkoutTrialEnd } from '@/modules/billing/domain/billing';
import { stripe } from '@better-auth/stripe';
import { openAPI, username } from 'better-auth/plugins';
import { BetterAuthOptions, BetterAuthPlugin } from 'better-auth/types';

// `export =` module and no esModuleInterop: a default import would be undefined at runtime.
// eslint-disable-next-line @typescript-eslint/no-require-imports
import StripeConstructor = require('stripe');

/** The one plan Kvintet sells (#253). Its price lives in Stripe; the code only knows the id. */
export const BILLING_PLAN = 'monthly';

export type StripeSettings = {
  secretKey: string;
  webhookSecret: string;
  priceId: string;
  /** The end of the user's invite trial (#256), so subscribing during it keeps the free days. */
  findTrialEnd?: (userId: string) => Promise<Date | null>;
};

export type StripeClient = InstanceType<typeof StripeConstructor>;

export const createStripeClient = (secretKey: string): StripeClient =>
  new StripeConstructor(secretKey);

/** Checkout's optional IČO field (key `ico`) and its label on Checkout and on invoices. */
const ICO_FIELD = 'ico';
const ICO_LABEL = 'IČO';

/**
 * Invoices (#255): Checkout keeps the IČO only on its session, so copy it to the Stripe customer's
 * invoice fields; every invoice, renewals included, then shows it. Repeating it writes the same value.
 * Logs nothing; a Stripe error fails the webhook and Stripe retries.
 */
export async function copyIcoToInvoices(
  stripe: Pick<StripeClient, 'customers'>,
  event: StripeConstructor.Event,
): Promise<void> {
  if (event.type !== 'checkout.session.completed') return;
  const session = event.data.object;
  const field = session.custom_fields.find((f) => f.key === ICO_FIELD);
  const ico = field?.numeric?.value ?? field?.text?.value;
  if (!ico || typeof session.customer !== 'string') return;
  await stripe.customers.update(session.customer, {
    invoice_settings: { custom_fields: [{ name: ICO_LABEL, value: ico }] },
  });
}

/**
 * The BetterAuth Stripe plugin: Checkout, Customer Portal and the signed webhook at
 * `/api/auth/stripe/webhook`. Billing details (company name, address, VAT ID, IČO) are collected
 * on Stripe Checkout and stay in Stripe; we store none of them. Stripe puts them on the invoice of
 * every payment (#255): the plugin's `customer_update` copies name and address, `onEvent` the IČO.
 */
export const stripePlugin = (settings: StripeSettings): BetterAuthPlugin => {
  const client = createStripeClient(settings.secretKey);
  return stripe({
    // The plugin's types come from Stripe's ESM build, ours from its CJS build: same class, two declarations.
    stripeClient: client as unknown as Parameters<
      typeof stripe
    >[0]['stripeClient'],
    stripeWebhookSecret: settings.webhookSecret,
    onEvent: (event) =>
      copyIcoToInvoices(client, event as unknown as StripeConstructor.Event),
    // Nobody's data goes to Stripe until they start a checkout.
    createCustomerOnSignUp: false,
    subscription: {
      enabled: true,
      plans: [{ name: BILLING_PLAN, priceId: settings.priceId }],
      getCheckoutSessionParams: async ({ user }) => ({
        params: {
          subscription_data: {
            trial_end: checkoutTrialEnd(
              (await settings.findTrialEnd?.(user.id)) ?? null,
              new Date(),
            ),
          },
          billing_address_collection: 'required',
          tax_id_collection: { enabled: true },
          custom_fields: [
            {
              key: ICO_FIELD,
              // The Czech company ID's own name, the same on an English and a Czech Checkout page.
              label: { type: 'custom', custom: ICO_LABEL },
              // Eight digits, so the copy to the invoice (max 140 chars) can never be refused.
              type: 'numeric',
              numeric: { minimum_length: 8, maximum_length: 8 },
              optional: true,
            },
          ],
        },
      }),
    },
  }) as unknown as BetterAuthPlugin;
};

export function resolveBetterAuthPlugins(
  nodeEnv?: string,
  stripeSettings?: StripeSettings,
): BetterAuthPlugin[] {
  return [
    ...(nodeEnv === 'production' ? [] : [openAPI()]),
    username(),
    ...(stripeSettings ? [stripePlugin(stripeSettings)] : []),
  ];
}

// Environments where the rate limit may be switched off. An allowlist, so a staging or preview
// deploy with some other NODE_ENV and the flag copied over still keeps the limit.
const RATE_LIMIT_OPT_OUT_ENVS = ['development', 'test'];

/**
 * Whether better-auth rate limits requests. `DISABLE_RATE_LIMIT=true` turns it off for the
 * Selenium suite (tests_selenium/), which signs in far more often than the sign-in limit allows;
 * it is honoured only in development and test.
 */
export function resolveRateLimitEnabled(
  nodeEnv: string | undefined,
  disableRateLimit: boolean,
  coreEnabled = true,
): boolean {
  const mayOptOut =
    nodeEnv !== undefined && RATE_LIMIT_OPT_OUT_ENVS.includes(nodeEnv);
  return mayOptOut && disableRateLimit ? false : coreEnabled;
}

export const betterAuthCoreConfig: BetterAuthOptions = {
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      '/sign-in/email': {
        window: 60,
        max: 10,
      },
      '/sign-up/email': {
        window: 60,
        max: 5,
      },
    },
  },
  session: {
    // "Active today" in the admin stats counts sessions refreshed today, so refresh hourly (default: daily).
    // shortcut: misses a user who signed in and out again today, add user.lastActiveAt if the number has to be exact
    updateAge: 60 * 60,
  },
  emailAndPassword: {
    enabled: true,
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        required: true,
        defaultValue: 'user',
        input: false,
      },
      // Set by the sign-up hook in the provider, never by the client.
      codeOfConductAcceptedAt: {
        type: 'date',
        required: false,
        input: false,
      },
      codeOfConductVersion: {
        type: 'string',
        required: false,
        input: false,
      },
    },
  },
  plugins: resolveBetterAuthPlugins(process.env.NODE_ENV),
};
