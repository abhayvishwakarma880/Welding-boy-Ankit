export const SITE_URL = "https://vishwakarmawelding.in";

export interface ServerCategory {
  _id: string;
  name: string;
}

export interface ServerImage {
  url: string;
  publicId: string;
}

export interface ServerRelatedProduct {
  _id: string;
  slug: string;
  name: string;
  price: number;
  discount: number;
  finalPrice: number;
  mainImage: { url: string };
  category: ServerCategory | null;
}

export interface ServerProduct {
  _id: string;
  name: string;
  slug: string;
  category: ServerCategory | null;
  price: number;
  discount: number;
  finalPrice: number;
  description: string;
  mainImage: ServerImage;
  galleryImages: ServerImage[];
  relatedProducts: ServerRelatedProduct[];
  aboutThisProduct: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface ServerPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const getApiBaseUrl = () => {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL || "";
  return base.replace(/\/+$/, "");
};

export async function fetchActiveCategoriesServer(): Promise<ServerCategory[]> {
  const base = getApiBaseUrl();
  if (!base) return [];
  try {
    const res = await fetch(`${base}/category/all?limit=100&isActive=true`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.data) ? json.data : [];
  } catch {
    return [];
  }
}

export async function fetchActiveProductsServer({
  page = 1,
  limit = 12,
  category = "",
  search = "",
}: {
  page?: number;
  limit?: number;
  category?: string;
  search?: string;
} = {}): Promise<{
  ok: boolean;
  data: ServerProduct[];
  pagination: ServerPagination;
}> {
  const fallback = {
    ok: false,
    data: [] as ServerProduct[],
    pagination: { total: 0, page, limit, totalPages: 1 },
  };
  const base = getApiBaseUrl();
  if (!base) return fallback;

  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    isActive: "true",
  });
  if (category) params.append("category", category);
  if (search) params.append("search", search);

  try {
    const res = await fetch(`${base}/products?${params.toString()}`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return fallback;
    const json = await res.json();
    return {
      ok: true,
      data: Array.isArray(json?.data) ? json.data : [],
      pagination: json?.pagination || fallback.pagination,
    };
  } catch {
    return fallback;
  }
}

export async function fetchProductBySlugServer(
  slugOrId: string
): Promise<ServerProduct | null> {
  const base = getApiBaseUrl();
  if (!base || !slugOrId) return null;

  try {
    const res = await fetch(`${base}/products/${encodeURIComponent(slugOrId)}`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    const json = await res.json();
    const product = json?.data;
    if (!product || product.isActive === false) return null;
    return product;
  } catch {
    return null;
  }
}

export interface ServerGalleryItem {
  _id: string;
  image: ServerImage;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export async function fetchActiveGalleryServer({
  page = 1,
  limit = 24,
}: {
  page?: number;
  limit?: number;
} = {}): Promise<{
  ok: boolean;
  data: ServerGalleryItem[];
  pagination: ServerPagination;
}> {
  const fallback = {
    ok: false,
    data: [] as ServerGalleryItem[],
    pagination: { total: 0, page, limit, totalPages: 1 },
  };
  const base = getApiBaseUrl();
  if (!base) return fallback;

  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    isActive: "true",
  });

  try {
    const res = await fetch(`${base}/gallery?${params.toString()}`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return fallback;
    const json = await res.json();
    return {
      ok: true,
      data: Array.isArray(json?.data) ? json.data : [],
      pagination: json?.pagination || fallback.pagination,
    };
  } catch {
    return fallback;
  }
}

export async function fetchAllActiveGalleryForSitemap(): Promise<
  ServerGalleryItem[]
> {
  const all: ServerGalleryItem[] = [];
  const limit = 100;
  let page = 1;
  let totalPages = 1;

  do {
    const res = await fetchActiveGalleryServer({ page, limit });
    if (!res.ok || res.data.length === 0) break;
    all.push(...res.data);
    totalPages = res.pagination.totalPages || 1;
    page += 1;
  } while (page <= totalPages && page <= 20);

  return all;
}

export interface ServerVideoItem {
  _id: string;
  video: ServerImage;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export async function fetchActiveVideosServer({
  page = 1,
  limit = 6,
}: {
  page?: number;
  limit?: number;
} = {}): Promise<{
  ok: boolean;
  data: ServerVideoItem[];
  pagination: ServerPagination;
}> {
  const fallback = {
    ok: false,
    data: [] as ServerVideoItem[],
    pagination: { total: 0, page, limit, totalPages: 1 },
  };
  const base = getApiBaseUrl();
  if (!base) return fallback;

  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    isActive: "true",
  });

  try {
    const res = await fetch(`${base}/videos?${params.toString()}`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return fallback;
    const json = await res.json();
    return {
      ok: true,
      data: Array.isArray(json?.data) ? json.data : [],
      pagination: json?.pagination || fallback.pagination,
    };
  } catch {
    return fallback;
  }
}

export async function fetchAllActiveProductsForSitemap(): Promise<ServerProduct[]> {
  const all: ServerProduct[] = [];
  const limit = 100;
  let page = 1;
  let totalPages = 1;

  do {
    const res = await fetchActiveProductsServer({ page, limit });
    if (!res.ok || res.data.length === 0) break;
    all.push(...res.data);
    totalPages = res.pagination.totalPages || 1;
    page += 1;
  } while (page <= totalPages && page <= 50);

  return all;
}
