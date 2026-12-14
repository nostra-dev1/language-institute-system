// Display current date

const dateElement = document.getElementById("currentDate");

if (dateElement) {
  dateElement.textContent = new Intl.DateTimeFormat("fa-IR", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date());
}
