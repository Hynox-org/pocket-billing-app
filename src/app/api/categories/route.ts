import { jsonOk, handleRouteError } from '@/lib/server/http';
import { getPublicCategoriesFromDefaults, getServerRepository, isSupabaseConfigured } from '@/lib/server/repository';

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const country = url.searchParams.get('country') || 'IN';
    const categories = isSupabaseConfigured()
      ? await getServerRepository().getCategories(country)
      : getPublicCategoriesFromDefaults(country);
    return jsonOk({ categories });
  } catch (error) {
    return handleRouteError(error);
  }
}
