const tg = window.Telegram?.WebApp;

let balance = 0;
let inventory = [];
let history = [];
let withdrawRequests = [];
let currentPage = "cases";
let selectedCaseId = null;
let isOpening = false;

const user = tg?.initDataUnsafe?.user || null;
const storagePrefix = `levuva_${user?.id || "guest"}_`;

const skinNames = [
  "P250 | Sand Dune",
  "Glock-18 | Candy Apple",
  "USP-S | Cortex",
  "AK-47 | Redline",
  "AWP | Neo-Noir",
  "M4A1-S | Hyper Beast",
  "Desert Eagle | Blaze",
  "Karambit | Doppler",
  "M9 Bayonet | Fade",
  "Sport Gloves | Vice"
];

const rarityNames = ["Обычный", "Промышленный", "Армейский", "Запрещенный", "Засекреченный", "Тайный", "Редкий"];

const cases = [
  { id: 1, name: "Starter Case", price: 100, icon: "100", skins: makeSkins("Starter", 100) },
  { id: 2, name: "Rival Case", price: 250, icon: "250", skins: makeSkins("Rival", 250) },
  { id: 3, name: "Clutch Case", price: 500, icon: "500", skins: makeSkins("Clutch", 500) },
  { id: 4, name: "Legend Case", price: 1000, icon: "1K", skins: makeSkins("Legend", 1000) }
];

function makeSkins(prefix, basePrice) {
  const colors = ["#9aa0a6", "#4b69ff", "#5e98d9", "#8847ff", "#d32ce6", "#eb4b4b", "#ffd166", "#06d6a0", "#00b4d8", "#f8f9fa"];

  return skinNames.map((name, index) => ({
    name: `${name} / ${prefix}`,
    price: Math.round(basePrice * (0.45 + index * 0.18)),
    color: colors[index],
    rarity: rarityNames[Math.min(index, rarityNames.length - 1)]
  }));
}

function initApp() {
  configureTelegram();
  loadData();
  updateUserCaption();
  updateStats();
  showPage("cases");
}

function configureTelegram() {
  if (!tg) return;

  tg.ready();
  tg.expand();
  tg.setHeaderColor("#11131a");
  tg.setBackgroundColor("#07080b");
  document.body.classList.add("telegram");
}

function updateUserCaption() {
  const caption = document.getElementById("userCaption");
  if (!caption) return;

  caption.innerText = user?.username
    ? `@${user.username}`
    : user?.first_name
      ? `${user.first_name}, CS2 Case Opening`
      : "CS2 Case Opening";
}

function saveData() {
  localStorage.setItem(storagePrefix + "balance", String(balance));
  localStorage.setItem(storagePrefix + "inventory", JSON.stringify(inventory));
  localStorage.setItem(storagePrefix + "history", JSON.stringify(history));
  localStorage.setItem(storagePrefix + "withdraw_requests", JSON.stringify(withdrawRequests));
}

function loadData() {
  const savedBalance = localStorage.getItem(storagePrefix + "balance");
  const savedInventory = localStorage.getItem(storagePrefix + "inventory");
  const savedHistory = localStorage.getItem(storagePrefix + "history");
  const savedWithdrawRequests = localStorage.getItem(storagePrefix + "withdraw_requests");

  balance = savedBalance !== null ? Number(savedBalance) : 0;
  inventory = normalizeItems(parseSavedArray(savedInventory));
  history = parseSavedArray(savedHistory);
  withdrawRequests = normalizeWithdrawRequests(parseSavedArray(savedWithdrawRequests));
}

function normalizeItems(items) {
  return items.map(item => ({
    ...item,
    rarity: rarityNames.includes(item.rarity) ? item.rarity : "Редкий"
  }));
}

function normalizeWithdrawRequests(requests) {
  return requests.map(request => ({
    ...request,
    status: request.status === "Ожидает выдачи" ? request.status : "Ожидает выдачи"
  }));
}

function parseSavedArray(value) {
  if (!value) return [];

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatMoney(value) {
  return `$${Number(value).toLocaleString("en-US")}`;
}

function openedCasesCount() {
  return history.filter(item => item.type === "opened").length;
}

function updateStats() {
  document.getElementById("balance").innerText = formatMoney(balance);
  document.getElementById("itemsCount").innerText = inventory.length;
  document.getElementById("openedCount").innerText = openedCasesCount();

  document.querySelectorAll(".bottom-nav button").forEach(button => {
    button.classList.toggle("active", button.dataset.nav === currentPage || (currentPage === "caseDetail" && button.dataset.nav === "cases"));
  });
}

function deposit() {
  balance += 1000;
  history.unshift({
    type: "deposit",
    text: `Баланс пополнен на ${formatMoney(1000)}`,
    createdAt: formatDate()
  });

  updateStats();
  saveData();
  showModal("Баланс пополнен", `Демо-пополнение: +${formatMoney(1000)}`);
}

function showPage(page) {
  if (isOpening) return;

  currentPage = page;

  if (page === "cases") renderCasesPage();
  if (page === "caseDetail") renderCaseDetailPage();
  if (page === "inventory") renderInventoryPage();
  if (page === "profile") renderProfilePage();

  updateStats();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderCasesPage() {
  document.getElementById("pageContent").innerHTML = `
    <div class="page-title">
      <h2>Кейсы</h2>
      <span>${cases.length} доступно</span>
    </div>

    <div class="cases-grid">
      ${cases.map(item => `
        <article class="case-card" onclick="openCasePage(${item.id})">
          <div class="case-icon">${item.icon}</div>
          <h3>${item.name}</h3>
          <p>${formatMoney(item.price)}</p>
          <button type="button" onclick="event.stopPropagation(); openCasePage(${item.id})">Открыть</button>
        </article>
      `).join("")}
    </div>
  `;
}

function openCasePage(caseId) {
  selectedCaseId = caseId;
  showPage("caseDetail");
}

function renderCaseDetailPage() {
  const selectedCase = cases.find(item => item.id === selectedCaseId);
  if (!selectedCase) {
    showPage("cases");
    return;
  }

  document.getElementById("pageContent").innerHTML = `
    <div class="page-title">
      <h2>${selectedCase.name}</h2>
      <span>${formatMoney(selectedCase.price)}</span>
    </div>

    <section class="case-detail">
      <div class="case-icon">${selectedCase.icon}</div>
      <div>
        <h3>${selectedCase.name}</h3>
        <p>Стоимость открытия: ${formatMoney(selectedCase.price)}</p>
        <div class="button-row">
          <button id="openCaseBtn" type="button" onclick="openSelectedCase()">Открыть кейс</button>
          <button class="secondary-btn" type="button" onclick="showPage('cases')">Назад</button>
        </div>
      </div>
    </section>

    <section class="opening-card" id="openingCard">
      <div class="opening-flare" aria-hidden="true"></div>
      <h3>Открытие кейса</h3>
      <p id="openingHint">Рулетка набирает скорость и остановится на выигранном предмете.</p>
      <div class="roulette-window">
        <div class="roulette-pointer"></div>
        <div class="roulette-line" id="rouletteLine"></div>
      </div>
    </section>

    <div class="page-title">
      <h2>Может выпасть</h2>
      <span>${selectedCase.skins.length} предметов</span>
    </div>

    <div class="inventory-list">
      ${selectedCase.skins.map(item => itemTemplate(item)).join("")}
    </div>
  `;
}

function itemTemplate(item) {
  return `
    <article class="item-card">
      <div class="item-top">
        <div class="item-main">
          <div class="skin-color" style="background:${item.color}; color:${item.color};"></div>
          <div>
            <div class="item-name">${item.name}</div>
            <div class="item-rarity">${item.rarity}</div>
          </div>
        </div>
        <div class="item-price">${formatMoney(item.price)}</div>
      </div>
    </article>
  `;
}

function openSelectedCase() {
  if (isOpening) return;

  const selectedCase = cases.find(item => item.id === selectedCaseId);
  if (!selectedCase) return;

  if (balance < selectedCase.price) {
    showModal("Недостаточно средств", `Нужно ${formatMoney(selectedCase.price)}. Нажми +$1000 для демо-пополнения.`);
    return;
  }

  balance -= selectedCase.price;
  updateStats();
  saveData();

  const finalSkin = selectedCase.skins[Math.floor(Math.random() * selectedCase.skins.length)];
  startCaseOpening(selectedCase, finalSkin);
}

function startCaseOpening(selectedCase, finalSkin) {
  isOpening = true;

  const openBtn = document.getElementById("openCaseBtn");
  const openingCard = document.getElementById("openingCard");
  const openingHint = document.getElementById("openingHint");
  const rouletteLine = document.getElementById("rouletteLine");

  openBtn.disabled = true;
  openBtn.innerText = "Открывается...";

  openingCard.style.display = "block";
  openingCard.classList.remove("reveal-win");
  openingCard.classList.add("is-opening");
  openingHint.innerText = "Кейс открыт. Рулетка раскручивается...";
  rouletteLine.style.transition = "none";
  rouletteLine.style.transform = "translateX(0)";
  rouletteLine.innerHTML = "";

  const finalIndex = 42;
  const items = [];

  for (let index = 0; index < finalIndex; index += 1) {
    items.push(selectedCase.skins[Math.floor(Math.random() * selectedCase.skins.length)]);
  }

  items.push(finalSkin);

  for (let index = 0; index < 8; index += 1) {
    items.push(selectedCase.skins[Math.floor(Math.random() * selectedCase.skins.length)]);
  }

  rouletteLine.innerHTML = items.map((skin, index) => `
    <div class="roulette-item" style="--delay:${index * 18}ms">
      <div class="skin-color" style="background:${skin.color}; color:${skin.color};"></div>
      <div class="roulette-name">${skin.name}</div>
      <div class="roulette-price">${formatMoney(skin.price)}</div>
    </div>
  `).join("");

  openingCard.scrollIntoView({ behavior: "smooth", block: "center" });

  setTimeout(() => {
    const rouletteWindow = document.querySelector(".roulette-window");
    const itemWidth = 145;
    const windowCenter = rouletteWindow.offsetWidth / 2;
    const itemCenter = itemWidth / 2;
    const randomOffset = Math.floor(Math.random() * 18) - 9;
    const finalTranslate = -((finalIndex * itemWidth) - windowCenter + itemCenter + randomOffset);

    openingHint.innerText = "Почти готово... ловим дроп.";
    rouletteLine.style.transition = "transform 6.4s cubic-bezier(0.08, 0.82, 0.12, 1)";
    rouletteLine.style.transform = `translateX(${finalTranslate}px)`;
  }, 120);

  setTimeout(() => {
    const winnerItem = rouletteLine.children[finalIndex];
    winnerItem?.classList.add("winner");
    openingCard.classList.remove("is-opening");
    openingCard.classList.add("reveal-win");
    openingHint.innerText = `Выпал ${finalSkin.name}`;

    if (tg?.HapticFeedback) {
      tg.HapticFeedback.impactOccurred("heavy");
    }
  }, 6500);

  setTimeout(() => {
    inventory.push(finalSkin);

    history.unshift({
      type: "opened",
      text: `Открыт ${selectedCase.name}: ${finalSkin.name} за ${formatMoney(finalSkin.price)}`,
      createdAt: formatDate()
    });

    saveData();
    updateStats();

    isOpening = false;
    openBtn.disabled = false;
    openBtn.innerText = "Открыть кейс";

    if (tg?.HapticFeedback) {
      tg.HapticFeedback.notificationOccurred("success");
    }

    showModal("Выигрыш", `Ты получил:\n${finalSkin.name}\nСтоимость: ${formatMoney(finalSkin.price)}`);
  }, 7300);
}

function renderInventoryPage() {
  const totalValue = inventory.reduce((sum, item) => sum + item.price, 0);

  document.getElementById("pageContent").innerHTML = `
    <div class="page-title">
      <h2>Инвентарь</h2>
      <span>${inventory.length} предметов</span>
    </div>

    ${inventory.length > 0 ? `<button class="danger-btn full-btn" type="button" onclick="sellAllItems()">Продать все за ${formatMoney(totalValue)}</button>` : ""}

    <div class="inventory-list">
      ${
        inventory.length === 0
          ? `<div class="empty-state">Инвентарь пуст. Открой первый кейс и забери предмет сюда.</div>`
          : inventory.map((item, index) => `
            <article class="item-card">
              <div class="item-top">
                <div class="item-main">
                  <div class="skin-color" style="background:${item.color}; color:${item.color};"></div>
                  <div>
                    <div class="item-name">${item.name}</div>
                    <div class="item-rarity">${item.rarity}</div>
                  </div>
                </div>
                <div class="item-price">${formatMoney(item.price)}</div>
              </div>
              <div class="item-actions">
                <button type="button" onclick="sellItem(${index})">Продать</button>
                <button type="button" onclick="openWithdrawForm(${index})">Вывести</button>
              </div>
            </article>
          `).join("")
      }
    </div>
  `;
}

function sellItem(index) {
  const item = inventory[index];
  if (!item) return;

  balance += item.price;
  inventory.splice(index, 1);
  history.unshift({
    type: "sold",
    text: `Продано ${item.name} за ${formatMoney(item.price)}`,
    createdAt: formatDate()
  });

  updateStats();
  saveData();
  renderInventoryPage();
  showModal("Продано", `${item.name} продан за ${formatMoney(item.price)}.`);
}

function sellAllItems() {
  const totalValue = inventory.reduce((sum, item) => sum + item.price, 0);
  const count = inventory.length;
  if (!count) return;

  balance += totalValue;
  inventory = [];

  history.unshift({
    type: "sold",
    text: `Проданы все предметы: ${count} шт. за ${formatMoney(totalValue)}`,
    createdAt: formatDate()
  });

  updateStats();
  saveData();
  renderInventoryPage();
  showModal("Все продано", `Продано ${count} предметов за ${formatMoney(totalValue)}.`);
}

function openWithdrawForm(index) {
  const item = inventory[index];
  if (!item) return;

  const tradeUrl = prompt(`Вставь Steam Trade URL для вывода:\n\n${item.name}`);
  if (!tradeUrl) return;

  if (!tradeUrl.includes("steamcommunity.com/tradeoffer/new")) {
    showModal("Ошибка", "Некорректный Steam Trade URL.");
    return;
  }

  const request = {
    id: Date.now(),
    itemName: item.name,
    itemPrice: item.price,
    tradeUrl,
    userId: user?.id || null,
    username: user?.username || null,
    status: "Ожидает выдачи",
    createdAt: formatDate()
  };

  withdrawRequests.unshift(request);
  history.unshift({
    type: "withdraw",
    text: `Создана заявка на вывод: ${item.name}`,
    createdAt: request.createdAt
  });
  inventory.splice(index, 1);

  notifyBotAboutWithdraw(request);
  saveData();
  updateStats();
  renderInventoryPage();

  showModal("Заявка создана", "Предмет ожидает ручной выдачи администратором.");
}

function notifyBotAboutWithdraw(request) {
  if (!tg?.sendData) return;

  tg.sendData(JSON.stringify({
    type: "withdraw_request",
    payload: request
  }));
}

function renderProfilePage() {
  const withdrawText = withdrawRequests.length
    ? withdrawRequests.slice(0, 8).map(req => `• ${req.itemName} - ${req.status}\nДата: ${req.createdAt}`).join("\n\n")
    : "Заявок нет.";

  document.getElementById("pageContent").innerHTML = `
    <div class="page-title">
      <h2>Профиль</h2>
      <span>${user?.username ? `@${user.username}` : "Demo"}</span>
    </div>

    <section class="profile-card">
      <p>Игрок: ${getDisplayName()}</p>
      <p>Баланс: ${formatMoney(balance)}</p>
      <p>Предметов: ${inventory.length}</p>
      <p>Открыто кейсов: ${openedCasesCount()}</p>
      <p>Заявок на вывод: ${withdrawRequests.length}</p>
      <button class="secondary-btn full-btn reset-btn" type="button" onclick="resetDemoState()">Сбросить демо</button>
    </section>

    <section class="profile-card">
      <h3>Заявки на вывод</h3>
      <p>${withdrawText}</p>
    </section>
  `;
}

function resetDemoState() {
  balance = 0;
  inventory = [];
  history = [];
  withdrawRequests = [];
  saveData();
  updateStats();
  showPage("cases");
  showModal("Демо сброшено", "Баланс, инвентарь и заявки очищены.");
}

function getDisplayName() {
  if (user?.first_name || user?.last_name) {
    return [user.first_name, user.last_name].filter(Boolean).join(" ");
  }

  return "Levuva Player";
}

function formatDate() {
  return new Date().toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function showModal(title, text) {
  document.getElementById("modalTitle").innerText = title;
  document.getElementById("modalText").innerText = text;
  document.getElementById("resultModal").style.display = "flex";
}

function closeModal() {
  document.getElementById("resultModal").style.display = "none";
}

initApp();
