const studentSelect = document.getElementById("placementStudent");
const placementForm = document.getElementById("placementForm");
const placementTable = document.getElementById("placementTable");

let students = JSON.parse(localStorage.getItem("students")) || [];
let placements = JSON.parse(localStorage.getItem("placements")) || [];

function saveData() {
  localStorage.setItem("students", JSON.stringify(students));
  localStorage.setItem("placements", JSON.stringify(placements));
}

function loadStudents() {
  studentSelect.innerHTML = '<option value="">انتخاب کنید</option>';

  students.forEach((student) => {
    const option = document.createElement("option");
    option.value = student.fileNumber;
    option.textContent = `${student.firstName} ${student.lastName} - پرونده ${student.fileNumber}`;

    studentSelect.appendChild(option);
  });
}

function renderPlacements() {
  placementTable.innerHTML = "";

  placements.forEach((placement) => {
    const row = document.createElement("tr");

    const values = [
      placement.studentName,
      placement.date,
      placement.type,
      placement.score,
      placement.level,
      placement.examiner,
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value || "-";
      row.appendChild(cell);
    });

    placementTable.appendChild(row);
  });

  document.getElementById("waitingCount").textContent = students.filter(
    (s) => s.status === "در انتظار تعیین سطح",
  ).length;

  document.getElementById("examCount").textContent = placements.length;

  document.getElementById("levelCount").textContent = students.filter(
    (s) => s.level && s.level !== "تعیین‌نشده",
  ).length;
}

placementForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const fileNumber = Number(studentSelect.value);

  const student = students.find((s) => Number(s.fileNumber) === fileNumber);

  if (!student) {
    alert("لطفاً یک زبان‌آموز انتخاب کنید.");
    return;
  }

  const placement = {
    id: Date.now(),
    fileNumber,
    studentName: `${student.firstName} ${student.lastName}`,
    date: document.getElementById("placementDate").value,
    type: document.getElementById("examType").value,
    score: Number(document.getElementById("examScore").value),
    level: document.getElementById("assignedLevel").value,
    examiner: document.getElementById("examiner").value.trim(),
    notes: document.getElementById("placementNotes").value.trim(),
  };

  if (
    !placement.date ||
    !placement.type ||
    !placement.level ||
    !placement.examiner ||
    !Number.isFinite(placement.score) ||
    placement.score < 0 ||
    placement.score > 100
  ) {
    alert("لطفاً تمام اطلاعات الزامی را به‌درستی وارد کنید.");
    return;
  }

  placements.push(placement);

  student.level = placement.level;
  student.status = "تعیین سطح شده";

  saveData();

  placementForm.reset();
  renderPlacements();
  loadStudents();

  alert("نتیجه تعیین سطح با موفقیت ثبت شد.");
});

loadStudents();
renderPlacements();
