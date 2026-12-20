/* =====================================
   LINGUA - IT SUPPORT
===================================== */

const supportForm = document.getElementById("supportForm");
const ticketsTable = document.getElementById("ticketsTable");
const ticketSearch = document.getElementById("ticketSearch");

function getTickets() {
  try {
    const data = JSON.parse(localStorage.getItem("supportTickets"));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    return [];
  }
}

function saveTickets(tickets) {
  localStorage.setItem("supportTickets", JSON.stringify(tickets));
}

function updateStats(tickets) {
  document.getElementById("totalTickets").textContent = tickets.length;
  document.getElementById("pendingTickets").textContent = tickets.filter(
    (ticket) => ticket.status === "در انتظار بررسی",
  ).length;
  document.getElementById("resolvedTickets").textContent = tickets.filter(
    (ticket) => ticket.status === "رسیدگی‌شده",
  ).length;
}

function renderTickets() {
  const tickets = getTickets();
  const search = ticketSearch.value.trim().toLowerCase();

  const filtered = tickets.filter((ticket) =>
    `${ticket.title} ${ticket.category} ${ticket.description}`
      .toLowerCase()
      .includes(search),
  );

  ticketsTable.innerHTML = "";

  filtered.forEach((ticket) => {
    const row = document.createElement("tr");

    const values = [ticket.title, ticket.category, ticket.date, ticket.status];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    const actions = document.createElement("td");

    const button = document.createElement("button");
    button.type = "button";
    button.className = "secondary-btn";
    button.textContent =
      ticket.status === "رسیدگی‌شده" ? "بازگشت به وضعیت باز" : "تکمیل درخواست";

    button.addEventListener("click", function () {
      const updatedTickets = getTickets();
      const selected = updatedTickets.find((item) => item.id === ticket.id);

      if (!selected) return;

      selected.status =
        selected.status === "رسیدگی‌شده" ? "در انتظار بررسی" : "رسیدگی‌شده";

      saveTickets(updatedTickets);
      renderTickets();
    });

    actions.appendChild(button);
    row.appendChild(actions);
    ticketsTable.appendChild(row);
  });

  document.getElementById("emptyTickets").style.display = filtered.length
    ? "none"
    : "block";

  updateStats(tickets);
}

supportForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const title = document.getElementById("ticketTitle").value.trim();
  const category = document.getElementById("ticketCategory").value;
  const description = document.getElementById("ticketDescription").value.trim();

  if (!title || !description) return;

  const tickets = getTickets();

  tickets.unshift({
    id: Date.now().toString(),
    title,
    category,
    description,
    date: new Intl.DateTimeFormat("fa-IR").format(new Date()),
    status: "در انتظار بررسی",
  });

  saveTickets(tickets);
  supportForm.reset();
  renderTickets();
});

ticketSearch.addEventListener("input", renderTickets);

renderTickets();
