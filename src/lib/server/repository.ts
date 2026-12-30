import { approvedPlans, quote } from '@/lib/shared/approvedPricing';
import { resolveMarketCategories } from '@/lib/shared/marketPlans';
import { countryInput } from '@/lib/server/validation';
import { isSupabaseConfigured } from '@/lib/server/supabaseAdmin';
import { supabaseRepository } from '@/lib/server/supabaseRepository';
import type { PublicCategory } from '@/lib/shared/types';
import type { ServerRepository } from '@/lib/storage/types';

export function getPublicCategoriesFromDefaults(country = 'IN'): PublicCategory[] {
  const code = countryInput(country);
  const plans = approvedPlans([]);
  return resolveMarketCategories(plans, code).map(
    ({ name, enabled, fee, trialDays, currency, country: marketCode, marketConfigured, pricingScope }: any) => ({
      name,
      enabled,
      fee,
      trialDays,
      currency,
      country: marketCode,
      marketConfigured,
      pricingScope,
      quote: quote({ name, fee, currency, country: marketCode }),
    })
  );
}

export function getServerRepository(): ServerRepository {
  return supabaseRepository;
}

export { isSupabaseConfigured };
