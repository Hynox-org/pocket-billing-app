import { NextResponse } from 'next/server';
import { handleRouteError } from '@/lib/server/http';
import { devLog } from '@/lib/server/logger';
import { getPublicCategoriesFromDefaults, getServerRepository, isSupabaseConfigured } from '@/lib/server/repository';

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const country = url.searchParams.get('country') || 'IN';
    const categories = isSupabaseConfigured()
      ? await getServerRepository().getCategories(country)
      : getPublicCategoriesFromDefaults(country);
    devLog('API', `<- 200 OK (/api/categories?country=${country}, ${categories.length} items)`);
    return NextResponse.json(
      { categories },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        },
      }
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
