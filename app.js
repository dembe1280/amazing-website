(() => {
  "use strict";
  const STORAGE_KEY = "pd-digital-banking-demo-v1";
  const seed = {
    balance: 24850.75,
    savings: 5200,
    goal: 10000,
    hidden: false,
    cardFrozen: false,
    notifications: true,
    beneficiaries: [
      { name: "Lerato Mokoena", account: "•• 1192", bank: "PD Demo" },
      { name: "Thabo Nkosi", account: "•• 8034", bank: "PD Demo" }
    ],
    transactions: [
      { name: "Salary payment", detail: "Demo income · Today", amount: 18500, type: "income", date: "Today" },
      { name: "Pick n Pay", detail: "Card purchase · Yesterday", amount: -642.5, type: "expense", date: "Yesterday" },
      { name: "Electricity", detail: "Prepaid electricity · 22 Dec", amount: -850, type: "expense", date: "22 Dec" },
      { name: "Transfer received", detail: "From Lerato · 20 Dec", amount: 1200, type: "income", date: "20 Dec" },
      { name: "Coffee shop", detail: "Card purchase · 19 Dec", amount: -95, type: "expense", date: "19 Dec" },
      { name: "Online subscription", detail: "Monthly service · 18 Dec", amount: -129, type: "expense", date: "18 Dec" }
    ]
  };
  let state = loadState();
  let pendingTransfer = null;
  let toastTimer;

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && typeof saved.balance === "number" && Array.isArray(saved.transactions)) return { ...structuredClone(seed), ...saved };
    } catch (_) {}
    return structuredClone(seed);
  }
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }
  const $ = id => document.getElementById(id);
  const money = value => "R " + Math.abs(value).toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
  function showToast(message) {
    const toast = $("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
  }
  function displayAmount(value) { return state.hidden ? "••••••" : money(value); }
  function renderBalance() {
    $("mainBalance").innerHTML = state.hidden ? "••••••••" : 'R ' + Math.floor(state.balance).toLocaleString("en-ZA") + '<span class="cents">.' + String(Math.round((state.balance % 1) * 100)).padStart(2,"0") + "</span>";
    const accountMoney = document.querySelectorAll("[data-money]");
    if (accountMoney[0]) accountMoney[0].textContent = displayAmount(state.balance);
    if (accountMoney[1]) accountMoney[1].textContent = displayAmount(state.savings);
    $("toggleBalance").innerHTML = (state.hidden ? '<svg class="svg-icon" aria-hidden="true"><use href="#i-eye-off"></use></svg> <span>Show</span>' : '<svg class="svg-icon" aria-hidden="true"><use href="#i-eye"></use></svg> <span>Hide</span>');
    $("toggleBalance").setAttribute("aria-label", state.hidden ? "Show balance" : "Hide balance");
    $("settingBalance").classList.toggle("on", !state.hidden);
    $("settingBalance").setAttribute("aria-pressed", String(!state.hidden));
    const percent = Math.min(100, Math.round(state.savings / state.goal * 100));
    $("goalPercent").textContent = percent + "%";
    $("goalProgress").style.width = percent + "%";
    $("goalTotal").innerHTML = (state.hidden ? "••••••" : money(state.savings)) + ' <small>/ ' + money(state.goal) + "</small>";
    $("savingsPercent").textContent = percent + "%";
    $("savingsProgress").style.width = percent + "%";
    $("savingsAmount").textContent = displayAmount(state.savings);
    const savedRows = document.querySelectorAll(".savings-main .detail-row strong");
    if (savedRows.length) {
      savedRows[0].textContent = displayAmount(state.savings);
      savedRows[1].textContent = displayAmount(Math.max(0, state.goal - state.savings));
    }
  }
  function transactionMarkup(item) {
    const incoming = item.type === "income";
    const sign = incoming ? "+" : "−";
    const icon = incoming ? '<svg class="svg-icon" aria-hidden="true"><use href="#i-arrow-down-left"></use></svg>' : '<svg class="svg-icon" aria-hidden="true"><use href="#i-arrow-up-right"></use></svg>';
    return '<div class="transaction-row"><div class="transaction-icon ' + item.type + '">' + icon + '</div><div class="transaction-main"><strong>' + escapeHtml(item.name) + '</strong><small>' + escapeHtml(item.detail) + '</small></div><div class="transaction-amount ' + item.type + '">' + sign + money(item.amount) + '</div></div>';
  }
  function renderTransactions() {
    $("recentTransactions").innerHTML = state.transactions.slice(0,4).map(transactionMarkup).join("");
    const filter = $("transactionFilter").value;
    const rows = state.transactions.filter(item => filter === "all" || item.type === filter);
    $("allTransactions").innerHTML = rows.length ? rows.map(transactionMarkup).join("") : '<p class="panel-copy">No transactions match this filter.</p>';
  }
  function renderBeneficiaries() {
    $("beneficiaryList").innerHTML = state.beneficiaries.map((person,index) => {
      const initials = person.name.split(" ").map(part => part[0]).slice(0,2).join("").toUpperCase();
      return '<div class="beneficiary-row"><div class="beneficiary-avatar">' + escapeHtml(initials) + '</div><div><strong>' + escapeHtml(person.name) + '</strong><small>' + escapeHtml(person.bank) + ' · ' + escapeHtml(person.account) + '</small></div><button type="button" data-remove-beneficiary="' + index + '" aria-label="Remove ' + escapeHtml(person.name) + '">Remove</button></div>';
    }).join("") || '<p class="panel-copy">No saved beneficiaries yet.</p>';
  }
  function renderCard() {
    $("cardStatusText").textContent = state.cardFrozen ? "Your demo card is frozen." : "Your demo card is active.";
    $("freezeCard").classList.toggle("on", !state.cardFrozen);
    $("freezeCard").setAttribute("aria-pressed", String(state.cardFrozen));
    $("freezeCard").setAttribute("aria-label", state.cardFrozen ? "Unfreeze demo card" : "Freeze demo card");
  }
  function renderAll() {
    renderBalance(); renderTransactions(); renderBeneficiaries(); renderCard();
    $("settingNotifications").classList.toggle("on", state.notifications);
    $("settingNotifications").setAttribute("aria-pressed", String(state.notifications));
  }

  const views = ["overview","transactions","payments","cards","savings","settings"];
  const titles = { overview:["Overview","Good day, Dembe","Here’s what’s happening with your money today."], transactions:["Transactions","Your activity","A clear view of money moving in your demo account."], payments:["Payments","Send money with ease","Create a simulated transfer or manage saved beneficiaries."], cards:["My cards","Your cards","Manage the controls on your virtual demo card."], savings:["Savings goals","Build towards something","Track your progress and keep your savings goal moving."], settings:["Settings","Make it yours","Manage your demo preferences and controls."] };
  function navigate(view) {
    if (!views.includes(view)) return;
    views.forEach(name => $(name + "View").classList.toggle("hidden", name !== view));
    document.querySelectorAll(".nav-link").forEach(button => button.classList.toggle("active", button.dataset.view === view));
    $("pageCrumb").textContent = titles[view][0];
    $("pageTitle").textContent = titles[view][1];
    $("pageSubtitle").textContent = titles[view][2];
    $("sidebar").classList.remove("open");
    window.scrollTo({top:0,behavior:"smooth"});
    if (view === "transactions") renderTransactions();
  }
  document.querySelectorAll(".nav-link").forEach(button => button.addEventListener("click", () => navigate(button.dataset.view)));
  document.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => navigate(button.dataset.go)));
  $("quickTransfer").addEventListener("click", () => navigate("payments"));
  document.querySelectorAll("[data-action]").forEach(button => button.addEventListener("click", () => {
    const action = button.dataset.action;
    if (action === "transfer") navigate("payments");
    if (action === "beneficiary") { navigate("payments"); showToast("Your saved beneficiaries are shown on this page."); }
    if (action === "statements") { navigate("transactions"); showToast("Your demo activity is shown below."); }
    if (action === "savings") navigate("savings");
  }));
  $("menuBtn").addEventListener("click", () => $("sidebar").classList.toggle("open"));
  $("toggleBalance").addEventListener("click", () => { state.hidden = !state.hidden; saveState(); renderBalance(); });
  $("settingBalance").addEventListener("click", () => { state.hidden = !state.hidden; saveState(); renderBalance(); });
  $("settingNotifications").addEventListener("click", () => { state.notifications = !state.notifications; saveState(); renderAll(); showToast(state.notifications ? "Demo notifications enabled." : "Demo notifications muted."); });
  $("transactionFilter").addEventListener("change", renderTransactions);
  $("freezeCard").addEventListener("click", () => { state.cardFrozen = !state.cardFrozen; saveState(); renderCard(); showToast(state.cardFrozen ? "Your demo card is frozen." : "Your demo card is active again."); });
  $("addSavings").addEventListener("click", () => {
    const amount = Math.min(500, Math.max(0, state.balance));
    if (!amount) return showToast("Your demo everyday balance is too low.");
    state.balance = Number((state.balance - amount).toFixed(2));
    state.savings = Number((state.savings + amount).toFixed(2));
    state.transactions.unshift({name:"Savings contribution",detail:"Moved to Goal Saver · Just now",amount:-amount,type:"expense",date:"Just now"});
    saveState(); renderAll(); showToast("R 500 added to your demo savings goal.");
  });
  $("addAccount").addEventListener("click", () => showToast("More demo account types are coming soon."));
  $("notificationsBtn").addEventListener("click", () => showToast(state.notifications ? "You’re all caught up. This is a demo inbox." : "Demo notifications are currently muted."));
  $("helpBtn").addEventListener("click", () => openModal("About this demo","PD Digital Banking is an independent demonstration. All balances, beneficiaries, cards and transfers are fictional and stay in this browser. No real bank connection is made.",[],"Got it",null));
  $("addBeneficiary").addEventListener("click", () => {
    const name = window.prompt("Enter a demo beneficiary name:");
    if (!name || !name.trim()) return;
    if (state.beneficiaries.some(person => person.name.toLowerCase() === name.trim().toLowerCase())) return showToast("That beneficiary is already saved.");
    state.beneficiaries.push({name:name.trim().slice(0,40),account:"•• " + String(Math.floor(1000 + Math.random()*9000)),bank:"PD Demo"});
    saveState(); renderBeneficiaries(); showToast("Demo beneficiary added.");
  });
  $("beneficiaryList").addEventListener("click", event => {
    const button = event.target.closest("[data-remove-beneficiary]");
    if (!button) return;
    const index = Number(button.dataset.removeBeneficiary);
    const person = state.beneficiaries[index];
    if (!person) return;
    if (window.confirm("Remove " + person.name + " from your demo beneficiaries?")) {
      state.beneficiaries.splice(index,1); saveState(); renderBeneficiaries(); showToast("Beneficiary removed.");
    }
  });

  function openModal(title,text,details,confirmText,onConfirm) {
    $("modalTitle").textContent = title; $("modalText").textContent = text;
    $("modalDetails").innerHTML = details.map(([label,value]) => '<div class="modal-detail"><span>' + escapeHtml(label) + '</span><strong>' + escapeHtml(value) + '</strong></div>').join("");
    $("modalConfirm").textContent = confirmText;
    $("modalConfirm").classList.toggle("hidden", !onConfirm);
    $("modalCancel").textContent = onConfirm ? "Cancel" : "Close";
    pendingTransfer = onConfirm;
    $("modalBackdrop").classList.remove("hidden");
  }
  function closeModal() { $("modalBackdrop").classList.add("hidden"); pendingTransfer = null; }
  $("modalClose").addEventListener("click", closeModal);
  $("modalCancel").addEventListener("click", closeModal);
  $("modalBackdrop").addEventListener("click", event => { if (event.target === $("modalBackdrop")) closeModal(); });
  $("modalConfirm").addEventListener("click", () => { if (pendingTransfer) pendingTransfer(); closeModal(); });

  $("transferForm").addEventListener("submit", event => {
    event.preventDefault();
    const recipient = $("recipient").value;
    const amount = Number($("amount").value);
    const reference = $("reference").value.trim() || "Demo transfer";
    if (!recipient) return showToast("Choose a beneficiary first.");
    if (!Number.isFinite(amount) || amount <= 0) return showToast("Enter a valid transfer amount.");
    if (amount > state.balance) return showToast("Your demo account does not have enough funds.");
    const transfer = {recipient,amount,reference};
    openModal("Review your transfer","Check the details before confirming this simulated payment.",[["Recipient",recipient],["Amount",money(amount)],["Reference",reference],["From","Everyday •• 4821"]],"Confirm demo transfer",() => {
      state.balance = Number((state.balance - amount).toFixed(2));
      if (recipient === "My savings") state.savings = Number((state.savings + amount).toFixed(2));
      state.transactions.unshift({name:"Transfer to " + recipient,detail:reference + " · Just now",amount:-amount,type:"expense",date:"Just now"});
      saveState(); renderAll(); $("transferForm").reset(); showToast("Demo transfer completed. No real money was moved.");
    });
  });
  function resetDemo() {
    if (!window.confirm("Reset all PD Digital Banking demo data to its original state?")) return;
    state = structuredClone(seed); saveState(); renderAll(); navigate("overview"); showToast("Demo data has been reset.");
  }
  $("resetBtn").addEventListener("click", resetDemo);
  $("settingsReset").addEventListener("click", resetDemo);
  $("todayLabel").textContent = new Intl.DateTimeFormat("en-ZA",{weekday:"long",day:"numeric",month:"long"}).format(new Date()).toUpperCase();
  renderAll();
})();