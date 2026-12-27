
const SAVE_KEY = "xenotech_tycoon_v1";

const defaultState = {
  money: 100000,
  research: 20,
  day: 1,
  xp: 0,
  level: 1,
  office: 1,
  employees: 1,
  jobs: [],
  products: [],
  inventory: {
    Processor: 2,
    RAM: 2,
    Storage: 2,
    GPU: 1
  },
  unlocked: [],
  componentsMade: 0,
  totalRevenue: 0,
  marketingDays: 0,
  lastTime: Date.now()
};

let state;

try {
  const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
  state = saved ? { ...defaultState, ...saved } : { ...defaultState };
  state.inventory = { ...defaultState.inventory, ...(saved?.inventory || {}) };
} catch {
  state = { ...defaultState, inventory: { ...defaultState.inventory } };
}

const componentData = {
  Processor: { cost: 8000, time: 30, research: 10, icon: "🧠" },
  RAM: { cost: 4000, time: 20, research: 5, icon: "💾" },
  GPU: { cost: 12000, time: 40, research: 15, icon: "🎮" },
  Storage: { cost: 5000, time: 25, research: 5, icon: "📀" }
};

const deviceData = {
  Phone: {
    cost: 15000,
    time: 35,
    parts: { Processor: 1, RAM: 1, Storage: 1 },
    revenue: 4500
  },
  Tablet: {
    cost: 22000,
    time: 45,
    parts: { Processor: 1, RAM: 1, Storage: 1 },
    revenue: 6500
  },
  Laptop: {
    cost: 30000,
    time: 55,
    parts: { Processor: 1, RAM: 1, Storage: 1, GPU: 1 },
    revenue: 9000
  }
};

function saveGame() {
  state.lastTime = Date.now();
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}

function money(value) {
  return "₦" + Math.floor(value).toLocaleString("en-NG");
}

function notify(message) {
  document.getElementById("message").textContent = message;
}

function spend(amount) {
  if (state.money < amount) {
    notify("Not enough money for this operation.");
    return false;
  }

  state.money -= amount;
  return true;
}

function freeSlots() {
  return 3 - state.jobs.length;
}

function addXP(amount) {
  state.xp += amount;

  while (state.xp >= 100 * state.level) {
    state.xp -= 100 * state.level;
    state.level++;
    notify("Congratulations! Your company reached level " + state.level + "!");
  }
}

function startDevice(name) {
  if (freeSlots() <= 0) {
    notify("All three development slots are occupied.");
    return;
  }

  const data = deviceData[name];

  if (!spend(data.cost)) return;

  for (const part in data.parts) {
    if ((state.inventory[part] || 0) < data.parts[part]) {
      state.money += data.cost;
      notify("Not enough " + part + " components. Develop or obtain more first.");
      return;
    }
  }

  for (const part in data.parts) {
    state.inventory[part] -= data.parts[part];
  }

  state.jobs.push({
    name,
    type: "device",
    remaining: Math.max(8, data.time - (state.employees - 1) * 5),
    total: Math.max(8, data.time - (state.employees - 1) * 5),
    revenue: data.revenue
  });

  notify(name + " development started!");
  render();
}

function startComponent(name) {
  if (freeSlots() <= 0) {
    notify("All three development slots are occupied.");
    return;
  }

  const data = componentData[name];

  if (!state.unlocked.includes(name)) {
    notify("Research " + name + " technology first.");
    return;
  }

  if (!spend(data.cost)) return;

  state.jobs.push({
    name,
    type: "component",
    remaining: Math.max(8, data.time - (state.employees - 1) * 5),
    total: Math.max(8, data.time - (state.employees - 1) * 5)
  });

  notify("Developing proprietary " + name + " technology.");
  render();
}

function researchComponent(name) {
  const data = componentData[name];

  if (state.unlocked.includes(name)) {
    notify(name + " research is already unlocked.");
    return;
  }

  if (state.research < data.research) {
    notify("Not enough research points.");
    return;
  }

  state.research -= data.research;
  state.unlocked.push(name);
  addXP(10);

  notify(name + " technology unlocked!");
  render();
}

function finishJob(job) {
  if (job.type === "component") {
    state.inventory[job.name] =
      (state.inventory[job.name] || 0) + 1;

    state.componentsMade++;
    state.research += 2;
    addXP(20);

    notify("Proprietary " + job.name + " completed!");
  } else {
    const proprietary = [];

    for (const part in deviceData[job.name].parts) {
      if (state.unlocked.includes(part) &&
          state.inventory[part] >= 0) {
        proprietary.push(part);
      }
    }

    state.products.push({
      name: job.name,
      revenue: job.revenue,
      proprietary: proprietary
    });

    addXP(35);
    notify(job.name + " successfully launched!");
  }
}

function getRevenue() {
  const base = state.products.reduce(
    (sum, product) => sum + product.revenue, 0
  );

  const officeBonus = 1 + (state.office - 1) * 0.1;
  const marketingBonus = state.marketingDays > 0 ? 1.5 : 1;

  return Math.floor(base * officeBonus * marketingBonus);
}

function getExpenses() {
  return 1000 + Math.max(0, state.employees - 1) * 400;
}

function advanceDay() {
  state.day++;

  const revenue = getRevenue();
  const expenses = getExpenses();
  const profit = revenue - expenses;

  state.money = Math.max(0, state.money + profit);
  state.totalRevenue += revenue;
  state.research += 2;

  if (state.marketingDays > 0) {
    state.marketingDays--;
  }

  addXP(Math.max(1, Math.floor(revenue / 1000)));

  notify("Day " + state.day + " financial report completed.");
}

function upgradeOffice() {
  if (!spend(20000)) return;

  state.office++;
  addXP(20);
  notify("Office upgraded to level " + state.office + "!");
  render();
}

function hireEmployee() {
  if (!spend(10000)) return;

  state.employees++;
  addXP(15);
  notify("New developer hired!");
  render();
}

function startMarketing() {
  if (!spend(3000)) return;

  state.marketingDays = 3;
  notify("Marketing campaign launched!");
  render();
}

function render() {
  document.getElementById("money").textContent = money(state.money);
  document.getElementById("research").textContent = state.research;
  document.getElementById("day").textContent = state.day;
  document.getElementById("level").textContent = state.level;

  const ranks = [
    "Startup",
    "Growing Business",
    "Established Company",
    "Technology Corporation",
    "Global Enterprise"
  ];

  document.getElementById("rank").textContent =
    ranks[Math.min(4, Math.floor((state.level - 1) / 3))];

  const xpNeeded = state.level * 100;
  document.getElementById("xpText").textContent =
    state.xp + " / " + xpNeeded + " XP";

  document.getElementById("xpBar").style.width =
    Math.min(100, state.xp / xpNeeded * 100) + "%";

  const revenue = getRevenue();
  const expenses = getExpenses();

  document.getElementById("revenue").textContent = money(revenue);
  document.getElementById("expenses").textContent = money(expenses);

  const profit = revenue - expenses;
  const profitElement = document.getElementById("profit");

  profitElement.textContent =
    (profit >= 0 ? "+" : "") + money(profit);

  profitElement.style.color = profit >= 0 ? "#6ee7a1" : "#fb7185";

  document.getElementById("slots").textContent =
    "Development slots: " + state.jobs.length + " / 3";

  document.getElementById("officeLevel").textContent = state.office;
  document.getElementById("employees").textContent = state.employees;
  document.getElementById("productCount").textContent = state.products.length;
  document.getElementById("componentCount").textContent = state.componentsMade;
  document.getElementById("totalRevenue").textContent = money(state.totalRevenue);

  document.getElementById("marketingStatus").textContent =
    state.marketingDays > 0
      ? state.marketingDays + " days remaining."
      : "No active campaign.";

  document.getElementById("jobs").innerHTML =
    state.jobs.length
      ? state.jobs.map(job => {
          const percent = 100 * (1 - job.remaining / job.total);

          return `
            <div class="job">
              <strong>${job.type === "device" ? "📱 " : "⚙️ "}${job.name}</strong>
              <small>${Math.ceil(job.remaining)} seconds remaining</small>
              <div class="job-progress">
                <div style="width:${percent}%"></div>
              </div>
            </div>`;
        }).join("")
      : '<p class="muted">No active projects.</p>';

  document.getElementById("products").innerHTML =
    state.products.length
      ? state.products.map(product => `
          <div class="product-row">
            <strong>${product.name}</strong>
            <small>Revenue: ${money(product.revenue)} per day</small>
            <small>Integrated technology: ${
              product.proprietary.length
                ? product.proprietary.join(", ")
                : "Third-party components"
            }</small>
          </div>
        `).join("")
      : '<p class="muted">No products released yet.</p>';

  document.getElementById("inventory").innerHTML =
    Object.entries(state.inventory).map(([name, count]) => `
      <div class="inventory-row between">
        <span>${name}</span><strong>${count}</strong>
      </div>
    `).join("");

  document.getElementById("componentChoices").innerHTML =
    Object.entries(componentData).map(([name, data]) => `
      <button class="choice"
        onclick="startComponent('${name}')">
        <span>${data.icon}</span>
        <strong>${name}</strong>
        <small>Cost: ${money(data.cost)}</small>
        <small>${state.unlocked.includes(name) ? "Unlocked" : "Research required"}</small>
      </button>
    `).join("");

  document.getElementById("researchChoices").innerHTML =
    Object.entries(componentData).map(([name, data]) => `
      <div class="research-row">
        <div class="between">
          <strong>${data.icon} ${name}</strong>
          <small>${data.research} RP</small>
        </div>
        <button onclick="researchComponent('${name}')"
          ${state.unlocked.includes(name) ? "disabled" : ""}>
          ${state.unlocked.includes(name) ? "Unlocked" : "Research"}
        </button>
      </div>
    `).join("");
}

function resetGame() {
  if (!confirm("Are you sure? All company progress will be lost.")) return;

  localStorage.removeItem(SAVE_KEY);
  location.reload();
}

document.querySelectorAll(".nav").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav").forEach(item =>
      item.classList.remove("active")
    );

    document.querySelectorAll(".tab").forEach(item =>
      item.classList.remove("active")
    );

    button.classList.add("active");
    document.getElementById(button.dataset.tab).classList.add("active");
  });
});

// Game clock: one in-game day = 60 real seconds.
function gameTick() {
  const now = Date.now();
  const elapsed = Math.min((now - state.lastTime) / 1000, 300);
  state.lastTime = now;

  for (const job of state.jobs) {
    job.remaining -= elapsed;
  }

  const completed = state.jobs.filter(job => job.remaining <= 0);
  state.jobs = state.jobs.filter(job => job.remaining > 0);

  completed.forEach(finishJob);

  if (now - (state.dayStart || now) >= 60000) {
    state.dayStart = now;
    advanceDay();
  }

  render();
  saveGame();
}

// Offline progress is capped at 2 hours.
const offlineSeconds = Math.min(
  7200,
  Math.max(0, (Date.now() - state.lastTime) / 1000)
);

if (offlineSeconds > 60) {
  notify("Welcome back! Offline time was limited to 2 hours.");
}

state.lastTime = Date.now();
state.dayStart = Date.now() - (offlineSeconds % 60) * 1000;

render();
setInterval(gameTick, 1000);
