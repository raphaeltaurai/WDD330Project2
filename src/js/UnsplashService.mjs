const ACCESS_KEY = import.meta.env.VITE_UNSPLASH_ACCESS_KEY;

async function requestUnsplash(url) {
  if (!ACCESS_KEY) {
    throw new Error("Unsplash access key missing (VITE_UNSPLASH_ACCESS_KEY)");
  }
  const res = await fetch(url, {
    headers: {
      Authorization: `Client-ID ${ACCESS_KEY}`,
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Unsplash error ${res.status}: ${text}`);
  }
  return res.json();
}

export async function searchHouseImages(query = "houses", perPage = 12, page = 1, orientation = "landscape") {
  const endpoint = new URL("https://api.unsplash.com/search/photos");
  endpoint.searchParams.set("query", query);
  endpoint.searchParams.set("page", String(page));
  endpoint.searchParams.set("per_page", String(perPage));
  endpoint.searchParams.set("order_by", "relevant");
  endpoint.searchParams.set("content_filter", "high");
  if (orientation) endpoint.searchParams.set("orientation", orientation);

  const data = await requestUnsplash(endpoint.toString());
  const results = Array.isArray(data.results) ? data.results : [];
  return results.map((r) => ({
    id: r.id,
    urlSmall: r.urls?.small || r.urls?.regular || r.urls?.thumb || "",
    urlRegular: r.urls?.regular || r.urls?.small || r.urls?.full || "",
    alt: r.alt_description || r.description || "House image",
    attribution: r.user?.name || "Unsplash Photographer",
    link: r.links?.html || "https://unsplash.com",
  }));
}

export async function getHouseListingImages(count) {
  try {
    const images = await searchHouseImages("houses exterior", count, 1, "landscape");
    return images;
  } catch (_) {
    return [];
  }
}

export async function getHouseInteriorImages(count) {
  try {
    const images = await searchHouseImages("house interior", count, 1, "landscape");
    return images;
  } catch (_) {
    return [];
  }
}


