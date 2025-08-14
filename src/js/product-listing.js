import ExternalServices from "./ExternalServices.mjs";
import HouseList from "./ProductList.mjs";
import { loadHeaderFooter, getParam, generateHouseImageUrls } from "./utils.mjs";
import { getHouseListingImages } from "./UnsplashService.mjs";

loadHeaderFooter();

const status = getParam("status"); // 'to rent' or 'to buy'
const dataSource = new ExternalServices();
const listElement = document.querySelector("#product-list");

// Add search and filter controls
document.addEventListener("DOMContentLoaded", () => {
  const section = document.querySelector(".products");
  const controls = document.createElement("div");
  controls.className = "house-controls";
  controls.innerHTML = `
    <input type="text" id="house-search" placeholder="Search by address or description..." style="padding:0.5em 1em; margin-right:1em; border-radius:6px; border:1px solid #ccc; width:220px;">
    <select id="price-filter" style="padding:0.5em 1em; border-radius:6px; border:1px solid #ccc;">
      <option value="all">All Prices</option>
      <option value="0-500">Under $500</option>
      <option value="500-1000">$500 - $1,000</option>
      <option value="1000-2000">$1,000 - $2,000</option>
      <option value="2000+">Over $2,000</option>
    </select>
  `;
  section.insertBefore(controls, section.children[1]);
});

let allHouses = [];
let filteredHouses = [];

async function loadAndRenderHouses() {
  // Fetch by status (category)
  const raw = await dataSource.getHousesByStatus(status);
  // Normalize fields expected by the renderer
  allHouses = raw.map(h => ({
    id: h.Id || h.id,
    name: h.Name || h.name,
    address: h.address,
    price: h.FinalPrice || h.price,
    status: h.status,
    description: h.description,
    image: h.Image || "",
  }));
  // Try Unsplash listing images; fall back to placeholders
  let listingImages = [];
  try {
    listingImages = await getHouseListingImages(allHouses.length);
  } catch (_) {}
  if (listingImages.length === allHouses.length) {
    allHouses = allHouses.map((h, i) => ({ ...h, image: listingImages[i]?.urlSmall || h.image }));
  } else {
    const placeholders = generateHouseImageUrls(allHouses.length);
    allHouses = allHouses.map((h, i) => ({ ...h, placeholder: placeholders[i] }));
  }
  filteredHouses = allHouses;
  if (filteredHouses.length === 0) {
    const list = document.getElementById("product-list");
    if (list) list.innerHTML = `<li class="cart-empty"><p>No houses found for “${status || "all"}”.</p></li>`;
  } else {
    renderFilteredHouses();
  }
}

function renderFilteredHouses() {
  // Use HouseList's renderList directly
  const houseList = new HouseList(status, dataSource, listElement);
  houseList.renderList(filteredHouses);
}

function applyFilters() {
  const searchValue = (document.getElementById("house-search")?.value || "").toLowerCase();
  const priceValue = document.getElementById("price-filter")?.value || "all";
  filteredHouses = allHouses.filter(house => {
    // Search filter
    const matchesSearch =
      house.address?.toLowerCase().includes(searchValue) ||
      house.description?.toLowerCase().includes(searchValue);
    // Price filter
    let matchesPrice = true;
    if (priceValue !== "all" && house.price) {
      const price = Number(house.price);
      if (priceValue === "0-500") matchesPrice = price < 500;
      else if (priceValue === "500-1000") matchesPrice = price >= 500 && price < 1000;
      else if (priceValue === "1000-2000") matchesPrice = price >= 1000 && price < 2000;
      else if (priceValue === "2000+") matchesPrice = price >= 2000;
    }
    return matchesSearch && matchesPrice;
  });
  renderFilteredHouses();
}

// Event listeners for search/filter
document.addEventListener("input", (e) => {
  if (e.target.id === "house-search" || e.target.id === "price-filter") {
    applyFilters();
  }
});

document.addEventListener("DOMContentLoaded", () => {
  const titleElement = document.querySelector(".products h2");
  if (titleElement && status) {
    titleElement.textContent = `Houses: ${status.charAt(0).toUpperCase() + status.slice(1)}`;
  }
  loadAndRenderHouses();
});

// Also invoke immediately to avoid timing issues where DOMContentLoaded has already fired
loadAndRenderHouses();

