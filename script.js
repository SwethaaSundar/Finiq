(function () {
  "use strict";

  const EXPENSE_CATEGORIES = [
    "Food & Drink",
    "Transport",
    "Housing",
    "Utilities",
    "Shopping",
    "Health",
    "Entertainment",
    "Other",
  ];
  const INCOME_CATEGORIES = [
    "Salary",
    "Freelance",
    "Gift",
    "Investment",
    "Other",
  ];
  const CAT_COLORS = [
    "#d8b34a",
    "#4fbe85",
    "#7fa8c9",
    "#c98fd0",
    "#e2635a",
    "#8b948e",
    "#d89a4a",
    "#5fc4b0",
  ];

  const fmt = new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  });
  const fmtDate = (iso) =>
    new Date(iso + "T00:00:00").toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  let nextId = 7;
  let transactions = [
    {
      id: 1,
      type: "income",
      desc: "Monthly salary",
      category: "Salary",
      amount: 3200.0,
      date: "2026-06-01",
    },
    {
      id: 2,
      type: "expense",
      desc: "Rent",
      category: "Housing",
      amount: 1150.0,
      date: "2026-06-02",
    },
    {
      id: 3,
      type: "expense",
      desc: "Grocery run",
      category: "Food & Drink",
      amount: 64.3,
      date: "2026-06-08",
    },
    {
      id: 4,
      type: "expense",
      desc: "Metro pass",
      category: "Transport",
      amount: 58.0,
      date: "2026-06-10",
    },
    {
      id: 5,
      type: "income",
      desc: "Logo design project",
      category: "Freelance",
      amount: 420.0,
      date: "2026-06-18",
    },
    {
      id: 6,
      type: "expense",
      desc: "Cinema night",
      category: "Entertainment",
      amount: 32.5,
      date: "2026-06-20",
    },
  ];

  let currentFilter = "all";
  let currentSearch = "";
  let currentType = "expense";
  let currentMonth = "all";

  // ---------- Elements ----------
  const balanceFigure = document.getElementById("balanceFigure");
  const incomeFigure = document.getElementById("incomeFigure");
  const expenseFigure = document.getElementById("expenseFigure");
  const categoryList = document.getElementById("categoryList");
  const monthlyList = document.getElementById("monthlyList");
  const registerBody = document.getElementById("registerBody");
  const emptyState = document.getElementById("emptyState");
  const entryCount = document.getElementById("entryCount");
  const searchInput = document.getElementById("searchInput");
  const filterPills = document.querySelectorAll(".pill");
  const monthSelect = document.getElementById("monthSelect");
  const themeButtons = document.querySelectorAll(".theme-toggle button");

  const dialog = document.getElementById("entryDialog");
  const entryForm = document.getElementById("entryForm");
  const descInput = document.getElementById("descInput");
  const amountInput = document.getElementById("amountInput");
  const categoryInput = document.getElementById("categoryInput");
  const dateInput = document.getElementById("dateInput");
  const typeButtons = document.querySelectorAll(".type-toggle button");
  const descField = document.getElementById("descField");
  const amountField = document.getElementById("amountField");
  const categoryField = document.getElementById("categoryField");
  const dateField = document.getElementById("dateField");
  const toast = document.getElementById("toast");
  const toastMessage = document.getElementById("toastMessage");
  let toastTimer = null;
  let lastAddedId = null;

  // ---------- Dialog open/close (manual overlay) ----------
  function openDialog() {
    entryForm.reset();
    clearErrors();
    setType("expense");
    dateInput.value = new Date().toISOString().slice(0, 10);
    dialog.classList.add("is-open");
    document.body.style.overflow = "hidden";
    descInput.focus();
  }
  function closeDialog() {
    dialog.classList.remove("is-open");
    document.body.style.overflow = "";
  }

  document
    .getElementById("openDialogBtn")
    .addEventListener("click", openDialog);
  document.getElementById("fabBtn").addEventListener("click", openDialog);
  document
    .getElementById("closeDialogBtn")
    .addEventListener("click", closeDialog);
  document.getElementById("cancelBtn").addEventListener("click", closeDialog);
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) closeDialog();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && dialog.classList.contains("is-open"))
      closeDialog();
  });

  // ---------- Type toggle ----------
  function setType(type) {
    currentType = type;
    typeButtons.forEach((btn) =>
      btn.setAttribute("aria-pressed", String(btn.dataset.type === type)),
    );
    populateCategories(type);
  }
  function populateCategories(type) {
    const list = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    categoryInput.innerHTML = list
      .map((c) => `<option value="${c}">${c}</option>`)
      .join("");
  }
  typeButtons.forEach((btn) =>
    btn.addEventListener("click", () => setType(btn.dataset.type)),
  );

  // ---------- Validation ----------
  function setFieldError(field, hasError) {
    field.classList.toggle("has-error", hasError);
  }
  function clearErrors() {
    [descField, amountField, categoryField, dateField].forEach((f) =>
      f.classList.remove("has-error"),
    );
  }
  function validateForm() {
    let valid = true;

    const descOk = descInput.value.trim().length > 0;
    setFieldError(descField, !descOk);
    if (!descOk) valid = false;

    const amount = parseFloat(amountInput.value);
    const amountOk = !isNaN(amount) && amount > 0;
    setFieldError(amountField, !amountOk);
    if (!amountOk) valid = false;

    const categoryOk = categoryInput.value.trim().length > 0;
    setFieldError(categoryField, !categoryOk);
    if (!categoryOk) valid = false;

    const dateOk = dateInput.value.trim().length > 0;
    setFieldError(dateField, !dateOk);
    if (!dateOk) valid = false;

    return valid;
  }
  // Clear a field's error as soon as the person fixes it
  descInput.addEventListener("input", () => setFieldError(descField, false));
  amountInput.addEventListener("input", () =>
    setFieldError(amountField, false),
  );
  categoryInput.addEventListener("change", () =>
    setFieldError(categoryField, false),
  );
  dateInput.addEventListener("input", () => setFieldError(dateField, false));

  // ---------- Toast ----------
  function showToast(message, isError) {
    toastMessage.textContent = message;
    toast.classList.toggle("toast-error", Boolean(isError));
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2600);
  }

  // ---------- Form submit ----------
  entryForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validateForm()) {
      const firstError = entryForm.querySelector(
        ".has-error input, .has-error select",
      );
      if (firstError) firstError.focus();
      return;
    }

    const amount = Math.round(parseFloat(amountInput.value) * 100) / 100;
    const desc = descInput.value.trim();
    const newEntry = {
      id: nextId++,
      type: currentType,
      desc: desc,
      category: categoryInput.value,
      amount: amount,
      date: dateInput.value,
    };
    transactions.push(newEntry);
    lastAddedId = newEntry.id;

    closeDialog();
    render();
    showToast(`Added "${desc}" to the register.`);
  });

  // ---------- Filters ----------
  filterPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      filterPills.forEach((p) => p.setAttribute("aria-pressed", "false"));
      pill.setAttribute("aria-pressed", "true");
      currentFilter = pill.dataset.filter;
      render();
    });
  });
  searchInput.addEventListener("input", () => {
    currentSearch = searchInput.value.trim().toLowerCase();
    render();
  });
  monthSelect.addEventListener("change", () => {
    currentMonth = monthSelect.value;
    render();
  });

  // ---------- Theme ----------
  function setTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    themeButtons.forEach((btn) =>
      btn.setAttribute(
        "aria-pressed",
        String(btn.dataset.themeChoice === theme),
      ),
    );
  }
  themeButtons.forEach((btn) =>
    btn.addEventListener("click", () => setTheme(btn.dataset.themeChoice)),
  );

  // Respect system preference on first load
  try {
    setTheme(
      window.matchMedia("(prefers-color-scheme: light)").matches
        ? "light"
        : "dark",
    );
  } catch (e) {
    setTheme("dark");
  }

  // ---------- Delete ----------
  function deleteEntry(id) {
    const entry = transactions.find((t) => t.id === id);
    transactions = transactions.filter((t) => t.id !== id);
    render();
    if (entry) showToast(`Removed "${entry.desc}" from the register.`, true);
  }

  // ---------- Rendering ----------
  function render() {
    // Totals across ALL entries (unaffected by filters)
    const totalIncome = transactions
      .filter((t) => t.type === "income")
      .reduce((s, t) => s + t.amount, 0);
    const totalExpense = transactions
      .filter((t) => t.type === "expense")
      .reduce((s, t) => s + t.amount, 0);
    const balance = totalIncome - totalExpense;

    balanceFigure.textContent = fmt.format(balance);
    balanceFigure.classList.toggle("negative", balance < 0);
    balanceFigure.classList.toggle("positive", balance >= 0);
    incomeFigure.textContent = fmt.format(totalIncome);
    expenseFigure.textContent = fmt.format(totalExpense);

    renderCategories(totalExpense);
    renderMonthOptions();
    renderMonthlySummary();
    renderRegister();
  }

  function renderMonthOptions() {
    const months = [...new Set(transactions.map((t) => t.date.slice(0, 7)))]
      .sort()
      .reverse();
    const prevValue = monthSelect.value;
    monthSelect.innerHTML =
      '<option value="all">All months</option>' +
      months
        .map((m) => {
          const label = new Date(m + "-01T00:00:00").toLocaleDateString(
            "en-GB",
            { month: "long", year: "numeric" },
          );
          return `<option value="${m}">${label}</option>`;
        })
        .join("");
    if (months.includes(prevValue) || prevValue === "all")
      monthSelect.value = prevValue;
    else {
      monthSelect.value = "all";
      currentMonth = "all";
    }
  }

  function renderCategories(totalExpense) {
    const byCategory = {};
    transactions
      .filter((t) => t.type === "expense")
      .forEach((t) => {
        byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
      });
    const entries = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);

    if (entries.length === 0) {
      categoryList.innerHTML = `<div class="empty-note">No expenses logged yet. Add one to see the breakdown.</div>`;
      return;
    }
    const max = entries[0][1];
    categoryList.innerHTML = entries
      .map(([cat, amt], i) => {
        const color = CAT_COLORS[i % CAT_COLORS.length];
        const widthPct = Math.max(6, Math.round((amt / max) * 100));
        return `
        <div class="cat-row">
          <div class="cat-name"><span class="dot" style="background:${color}"></span>${cat}</div>
          <div class="cat-track"><div class="cat-fill" style="width:${widthPct}%; background:${color};"></div></div>
          <div class="cat-amount mono">${fmt.format(amt)}</div>
        </div>`;
      })
      .join("");
  }

  function renderMonthlySummary() {
    const byMonth = {};
    transactions.forEach((t) => {
      const key = t.date.slice(0, 7);
      if (!byMonth[key]) byMonth[key] = { income: 0, expense: 0 };
      if (t.type === "income") byMonth[key].income += t.amount;
      else byMonth[key].expense += t.amount;
    });
    const months = Object.keys(byMonth).sort().reverse();

    if (months.length === 0) {
      monthlyList.innerHTML = `<div class="empty-note">No entries yet. Add one to see monthly totals.</div>`;
      return;
    }

    monthlyList.innerHTML = months
      .map((key) => {
        const { income, expense } = byMonth[key];
        const net = income - expense;
        const label = new Date(key + "-01T00:00:00").toLocaleDateString(
          "en-GB",
          { month: "long", year: "numeric" },
        );
        const netClass = net >= 0 ? "positive" : "negative";
        const activeClass = key === currentMonth ? " is-active" : "";
        return `
        <button type="button" class="month-row${activeClass}" data-month="${key}">
          <span class="month-label">${label}</span>
          <span class="month-figure mono"><span class="figure-label">Income</span>${fmt.format(income)}</span>
          <span class="month-figure mono"><span class="figure-label">Expenses</span>${fmt.format(expense)}</span>
          
        </button>`;
      })
      .join("");

    monthlyList.querySelectorAll(".month-row").forEach((row) => {
      row.addEventListener("click", () => {
        const key = row.dataset.month;
        currentMonth = currentMonth === key ? "all" : key;
        monthSelect.value = currentMonth;
        render();
        registerBody
          .closest("section")
          .scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  function renderRegister() {
    // Running balance computed over ALL transactions in chronological order
    const asc = [...transactions].sort((a, b) =>
      a.date === b.date ? a.id - b.id : a.date < b.date ? -1 : 1,
    );
    let running = 0;
    const runningMap = {};
    asc.forEach((t) => {
      running += t.type === "income" ? t.amount : -t.amount;
      runningMap[t.id] = running;
    });

    // Apply filter + search, then sort newest first for display
    let visible = transactions
      .filter((t) => {
        if (currentFilter !== "all" && t.type !== currentFilter) return false;
        if (currentMonth !== "all" && t.date.slice(0, 7) !== currentMonth)
          return false;
        if (
          currentSearch &&
          !(
            t.desc.toLowerCase().includes(currentSearch) ||
            t.category.toLowerCase().includes(currentSearch)
          )
        )
          return false;
        return true;
      })
      .sort((a, b) =>
        a.date === b.date ? b.id - a.id : a.date > b.date ? -1 : 1,
      );

    entryCount.textContent = `${transactions.length} entr${transactions.length === 1 ? "y" : "ies"}`;

    if (visible.length === 0) {
      registerBody.innerHTML = "";
      emptyState.style.display = "block";
      return;
    }
    emptyState.style.display = "none";

    registerBody.innerHTML = visible
      .map((t) => {
        const isIncome = t.type === "income";
        const sign = isIncome ? "+" : "−";
        const amtClass = isIncome ? "amt-credit" : "amt-debit";
        const bal = runningMap[t.id];
        const rowClass = t.id === lastAddedId ? ' class="row-new"' : "";
        return `
        <tr${rowClass}>
          <td class="row-date" data-label="Date">${fmtDate(t.date)}</td>
          <td class="cell-main" data-label="Description">
            <span class="row-desc">${escapeHtml(t.desc)}</span>
            <span class="row-cat">${escapeHtml(t.category)}</span>
          </td>
          <td class="num mono ${amtClass}" data-label="Amount">${sign} ${fmt.format(t.amount)}</td>
          <td class="num mono balance-cell" data-label="Running balance">${fmt.format(bal)}</td>
          <td data-label="">
            <button class="del-btn" aria-label="Delete entry: ${escapeHtml(t.desc)}" data-id="${t.id}">🗑</button>
          </td>
        </tr>`;
      })
      .join("");
    lastAddedId = null;

    registerBody.querySelectorAll(".del-btn").forEach((btn) => {
      btn.addEventListener("click", () => deleteEntry(Number(btn.dataset.id)));
    });
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  // ---------- Init ----------
  populateCategories("expense");
  render();
})();
