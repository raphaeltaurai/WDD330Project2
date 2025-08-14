import { renderListWithTemplate, generateHouseImageUrls } from "./utils.mjs";

function toDisplayHouse(raw) {
  return {
    id: raw.Id || raw.id,
    name: raw.Name || raw.name,
    address: raw.address,
    price: raw.FinalPrice || raw.price,
    status: raw.status,
    description: raw.description,
    image: raw.Image || "",
  };
}

function houseCardTemplate(house) {
  // Build image URL: prefer placeholder if none in data
  let imageSrc = house.image;
  if (!imageSrc) {
    imageSrc = house.placeholder || "";
  }
  if (!imageSrc) imageSrc = "https://via.placeholder.com/400x300?text=No+Image";
  const address = house.address || "";
  const price = house.price ? `$${Number(house.price).toLocaleString()}` : "";
  const status = house.status ? house.status.charAt(0).toUpperCase() + house.status.slice(1) : "";
  const statusParam = house.status ? encodeURIComponent(house.status) : "";

  return `<li class="house-card">
    <a href="/product_pages/?house=${house.id}${statusParam ? `&status=${statusParam}` : ""}">
      <img src="${imageSrc}" alt="House image">
      <div class="card-content">
        <h2 class="card__address">${address}</h2>
        <p class="house-card__price">${price}</p>
        <span class="house-card__status">${status}</span>
      </div>
    </a>
  </li>`;
}

export default class HouseList {
  constructor(status, dataSource, listElement) {
    this.status = status;
    this.dataSource = dataSource;
    this.listElement = listElement;
  }

  async init() {
    let list = await this.dataSource.getHousesByStatus(this.status);
    list = list.map(toDisplayHouse);
    const placeholders = generateHouseImageUrls(list.length);
    list = list.map((h, i) => ({ ...h, placeholder: placeholders[i] }));
    this.renderList(list);
  }

  renderList(list) {
    // Use images from /images if Image in data looks like a simple filename
    const normalized = list.map(h => {
      let img = h.image;
      if (img && !img.startsWith("http") && !img.startsWith("/")) {
        img = `/images/${img}`;
      }
      return { ...h, image: img };
    });
    renderListWithTemplate(houseCardTemplate, this.listElement, normalized, "afterbegin", true);
  }
} 
