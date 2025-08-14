const baseURL = import.meta.env.VITE_SERVER_URL;

// Helper to detect if we should use local JSON
function useLocalJson() {
  return !baseURL || baseURL === "undefined";
}

async function tryLoadLocalHouses() {
  const candidates = [
    "/json/houses.json",
    "json/houses.json",
    "/public/json/houses.json",
  ];
  for (const path of candidates) {
    try {
      const res = await fetch(path);
      if (res.ok) {
        return await res.json();
      }
    } catch (_) {
      // continue
    }
  }
  throw new Error("Unable to load local houses.json from any known path");
}

async function convertToJson(res) {
  const jsonResponse = await res.json();
  if (res.ok) {
    return jsonResponse;
  } else {
    throw { name: "servicesError", message: jsonResponse };
  }
}

export default class ExternalServices {
  constructor() {}

  // Fetch all houses (now using /products endpoint)
  async getAllHouses() {
    if (useLocalJson()) {
      return await tryLoadLocalHouses();
    }
    // Prefer backend when configured, but gracefully fall back to local on any error
    try {
      const response = await fetch(`${baseURL}products`);
      const data = await convertToJson(response);
      return data;
    } catch (err) {
      return await tryLoadLocalHouses();
    }
  }

  // Fetch houses by status (to rent or to buy)
  async getHousesByStatus(status) {
    // If the API provides a way to filter by status, use it. Otherwise, filter client-side.
    const allHouses = await this.getAllHouses();
    if (!status) return allHouses;
    // Assume status is a property like 'for_rent' or 'for_sale' on the house object
    return allHouses.filter(house => house.status && house.status.toLowerCase() === status.toLowerCase());
  }

  // Fetch house by ID (now using /products endpoint)
  async findHouseById(id) {
    // Prefer backend when configured
    if (!useLocalJson()) {
      try {
        const response = await fetch(`${baseURL}products/${id}`);
        const data = await convertToJson(response);
        return data;
      } catch (_) {
        // fall through to local
      }
    }
    // Fallback to local json
    const list = await tryLoadLocalHouses();
    const match = list.find(h => String(h.Id || h.id) === String(id));
    if (!match) throw new Error(`House with id ${id} not found`);
    return match;
  }

  // Fetch houses in a place (optional, for future use, using /products endpoint as placeholder)
  async getHousesByPlace(placeId) {
    const response = await fetch(`${baseURL}products?placeId=${placeId}`);
    const data = await convertToJson(response);
    return data;
  }

  // Fetch house owner info (optional, for detail page, using /products endpoint as placeholder)
  async getHouseOwner(id) {
    try {
      if (!useLocalJson()) {
        const response = await fetch(`${baseURL}products/${id}/owners`);
        const data = await convertToJson(response);
        return data;
      }
    } catch (_) {}
    // Local fallback: simple mock owner
    return [{ name: "Assigned Agent", contact: "+263 71 234 5678" }];
  }

  // Fetch house reviews (optional, for detail page, using /products endpoint as placeholder)
  async getHouseReviews(id) {
    try {
      if (!useLocalJson()) {
        const response = await fetch(`${baseURL}products/${id}/reviews`);
        const data = await convertToJson(response);
        return data;
      }
    } catch (_) {}
    // Local fallback: no reviews
    return [];
  }

  // Mock checkout endpoint for local/offline usage
  async checkout(orderData) {
    // If backend exists, try it first
    if (!useLocalJson()) {
      try {
        const res = await fetch(`${baseURL}checkout`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(orderData),
        });
        const data = await convertToJson(res);
        return data;
      } catch (_) {
        // fall back to mock below
      }
    }
    // Local mock response
    return {
      success: true,
      orderId: Math.floor(Math.random() * 1_000_000).toString(),
      message: "Order completed",
    };
  }
}
