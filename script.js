const EXCEL_URL = "https://docs.google.com/spreadsheets/d/1t4JepZil4EdBWnf_BPiMlYLUPIJOMMbrjqsI9BgToxQ/export?format=xlsx";

let menuItems = [];
let activeCategory = "Все";
let selectedDish = null;
let cart = [];

// Элементы DOM
const menuGrid = document.getElementById("menuGrid");
const categoryButtons = document.getElementById("categoryButtons");

const burgerBtn = document.getElementById("burgerBtn");
const mobileNav = document.getElementById("mobileNav");

const itemModal = document.getElementById("itemModal");
const closeModal = document.getElementById("closeModal");
const modalAddBtn = document.getElementById("modalAddBtn");

const cartModal = document.getElementById("cartModal");
const openCartBtn = document.getElementById("openCartBtn");
const closeCartModal = document.getElementById("closeCartModal");
const cartItemsEl = document.getElementById("cartItems");
const cartCountEl = document.getElementById("cartCount");
const cartTotalEl = document.getElementById("cartTotal");
const clearCartBtn = document.getElementById("clearCartBtn");
const checkoutBtn = document.getElementById("checkoutBtn");
const cartMessageEl = document.getElementById("cartMessage");

// Бургер-меню
burgerBtn.addEventListener("click", () => {
  burgerBtn.classList.toggle("active");
  mobileNav.classList.toggle("open");
});

mobileNav.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    burgerBtn.classList.remove("active");
    mobileNav.classList.remove("open");
  });
});

// Загрузка и парсинг таблицы menu.xlsx
async function loadMenuFromExcel(url) {
  menuGrid.innerHTML = "<p>Загрузка меню...</p>";

  try {
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const buffer = await response.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array" });
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    const rawRows = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

    menuItems = rawRows
      .map(row => ({
        name: String(row["Название"] || "").trim(),
        price: Number(row["Цена"]) || 0,
        category: String(row["Категория"] || "Другое").trim() || "Другое",
        image: String(row["Картинка"] || "images/placeholder.png").trim() || "images/placeholder.png",
        description: String(row["Описание"] || "").trim()
      }))
      .filter(item => item.name.length > 0);

    if (menuItems.length === 0) {
      menuGrid.innerHTML = "<p>В таблице menu.xlsx нет позиций меню.</p>";
      categoryButtons.innerHTML = "";
      return;
    }

    activeCategory = "Все";
    renderCategories();
    renderMenu();
  } catch (error) {
    console.error("Ошибка загрузки menu.xlsx:", error);
    categoryButtons.innerHTML = "";
    menuGrid.innerHTML =
      "<p>Не удалось загрузить menu.xlsx. Запустите проект через локальный сервер и проверьте наличие файла.</p>";
  }
}

// Отрисовка кнопок категорий
function renderCategories() {
  const categories = ["Все", ...new Set(menuItems.map(item => item.category))];
  categoryButtons.innerHTML = "";

  categories.forEach(category => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cat-btn" + (category === activeCategory ? " active" : "");
    btn.textContent = category;
    btn.addEventListener("click", () => {
      activeCategory = category;
      renderCategories();
      renderMenu();
    });
    categoryButtons.appendChild(btn);
  });
}

// Отрисовка карточек меню
function renderMenu() {
  menuGrid.innerHTML = "";

  const filtered = activeCategory === "Все"
    ? menuItems
    : menuItems.filter(item => item.category === activeCategory);

  filtered.forEach(item => {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="card-clickable">
        <img src="${item.image}" alt="${item.name}" onerror="this.src='images/placeholder.png'">
        <h3>${item.name}</h3>
      </div>
      <div class="card-bottom">
        <span class="price-badge">${item.price} ₽</span>
        <button class="btn-add" type="button">В корзину</button>
      </div>
    `;

    card.querySelector(".card-clickable").addEventListener("click", () => openItemModal(item));
    card.querySelector(".btn-add").addEventListener("click", () => addToCart(item));
    menuGrid.appendChild(card);
  });
}

// Модальное окно блюда
function openItemModal(item) {
  selectedDish = item;
  document.getElementById("modalImg").src = item.image;
  document.getElementById("modalImg").alt = item.name;
  document.getElementById("modalTitle").textContent = item.name;
  document.getElementById("modalDesc").textContent = item.description || "Описание отсутствует.";
  document.getElementById("modalPrice").textContent = `${item.price} ₽`;
  itemModal.classList.add("open");
}

modalAddBtn.addEventListener("click", () => {
  if (selectedDish) {
    addToCart(selectedDish);
    itemModal.classList.remove("open");
  }
});

closeModal.addEventListener("click", () => itemModal.classList.remove("open"));
itemModal.addEventListener("click", event => {
  if (event.target === itemModal) itemModal.classList.remove("open");
});

// Корзина
function addToCart(item) {
  const existing = cart.find(entry => entry.name === item.name);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      name: item.name,
      price: item.price,
      qty: 1
    });
  }
  cartMessageEl.textContent = "";
  updateCartUI();
}

function changeQty(name, delta) {
  const index = cart.findIndex(entry => entry.name === name);
  if (index === -1) return;

  cart[index].qty += delta;
  if (cart[index].qty <= 0) {
    cart.splice(index, 1);
  }
  cartMessageEl.textContent = "";
  updateCartUI();
}

function updateCartUI() {
  const totalCount = cart.reduce((sum, entry) => sum + entry.qty, 0);
  const totalPrice = cart.reduce((sum, entry) => sum + entry.price * entry.qty, 0);

  cartCountEl.textContent = totalCount;
  cartTotalEl.textContent = `${totalPrice} ₽`;

  if (cart.length === 0) {
    cartItemsEl.innerHTML = '<p class="cart-empty">Корзина пока пуста</p>';
    return;
  }

  cartItemsEl.innerHTML = "";
  cart.forEach(entry => {
    const row = document.createElement("div");
    row.className = "cart-row";
    row.innerHTML = `
      <div class="cart-row-info">
        <strong>${entry.name}</strong>
        <span>${entry.price} ₽ × ${entry.qty} = ${entry.price * entry.qty} ₽</span>
      </div>
      <div class="cart-qty">
        <button class="qty-btn minus" type="button">−</button>
        <span>${entry.qty}</span>
        <button class="qty-btn plus" type="button">+</button>
      </div>
    `;

    row.querySelector(".minus").addEventListener("click", () => changeQty(entry.name, -1));
    row.querySelector(".plus").addEventListener("click", () => changeQty(entry.name, 1));
    cartItemsEl.appendChild(row);
  });
}

openCartBtn.addEventListener("click", () => {
  cartMessageEl.textContent = "";
  updateCartUI();
  cartModal.classList.add("open");
});

closeCartModal.addEventListener("click", () => cartModal.classList.remove("open"));
cartModal.addEventListener("click", event => {
  if (event.target === cartModal) cartModal.classList.remove("open");
});

clearCartBtn.addEventListener("click", () => {
  cart = [];
  cartMessageEl.textContent = "Корзина очищена.";
  updateCartUI();
});

checkoutBtn.addEventListener("click", () => {
  if (cart.length === 0) {
    cartMessageEl.textContent = "Добавьте хотя бы одну позицию.";
    return;
  }
  const sum = cart.reduce((acc, entry) => acc + entry.price * entry.qty, 0);
  cart = [];
  updateCartUI();
  cartMessageEl.textContent = `Заказ на сумму ${sum} ₽ оформлен (демо).`;
});

// Слайдер в шапке
const slides = [
  { img: "images/hero1.jpg", title: "Если отдыхать, то в Rostic's!" },
  { img: "images/hero2.jpg", title: "Вкусные обеды каждый день!" },
  { img: "images/hero3.jpg", title: "Попробуйте наши новинки!" }
];
let slideIndex = 0;

document.getElementById("prevSlide").addEventListener("click", () => {
  slideIndex = (slideIndex - 1 + slides.length) % slides.length;
  updateSlide();
});

document.getElementById("nextSlide").addEventListener("click", () => {
  slideIndex = (slideIndex + 1) % slides.length;
  updateSlide();
});

function updateSlide() {
  document.getElementById("heroImage").src = slides[slideIndex].img;
  document.getElementById("heroTitle").textContent = slides[slideIndex].title;
}

// Старт
document.addEventListener("DOMContentLoaded", () => {
  updateCartUI();
  loadMenuFromExcel(EXCEL_URL);
});
