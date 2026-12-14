const searchInput = document.getElementById("studentSearch");
const statusFilter = document.getElementById("statusFilter");
const studentsList = document.getElementById("studentsList");
const emptyMessage = document.getElementById("emptyMessage");

let students = JSON.parse(localStorage.getItem("students")) || [];

function saveStudents() {
  localStorage.setItem("students", JSON.stringify(students));
}

function renderStudents() {
  const search = searchInput.value.trim().toLowerCase();
  const status = statusFilter.value;

  const filtered = students.filter((student) => {
    const name =
      `${student.firstName || ""} ${student.lastName || ""}`.toLowerCase();

    const matchesSearch =
      name.includes(search) ||
      String(student.nationalId || "").includes(search) ||
      String(student.fileNumber || "").includes(search);

    const isPending = student.status === "در انتظار تعیین سطح";

    const matchesStatus =
      status === "all" ||
      (status === "pending" && isPending) ||
      (status === "placed" && !isPending);

    return matchesSearch && matchesStatus;
  });

  studentsList.innerHTML = "";

  filtered.forEach((student) => {
    const row = document.createElement("tr");

    const values = [
      student.fileNumber,
      `${student.firstName || ""} ${student.lastName || ""}`,
      student.nationalId,
      student.phone,
      student.level || "تعیین‌نشده",
      student.status || "در انتظار تعیین سطح",
    ];

    values.forEach((value, index) => {
      const cell = document.createElement("td");
      cell.textContent = value || "-";

      if (index === 5) {
        const badge = document.createElement("span");
        badge.className = "status pending-status";
        badge.textContent = value || "-";
        cell.textContent = "";
        cell.appendChild(badge);
      }

      row.appendChild(cell);
    });

    const actions = document.createElement("td");
    actions.className = "student-actions";

    const viewBtn = document.createElement("button");
    viewBtn.className = "view-btn";
    viewBtn.textContent = "مشاهده";
    viewBtn.onclick = () => showStudent(student);

    const editBtn = document.createElement("button");
    editBtn.className = "edit-btn";
    editBtn.textContent = "ویرایش";
    editBtn.onclick = () => editStudent(student);

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "حذف";
    deleteBtn.onclick = () => deleteStudent(student.fileNumber);

    actions.append(viewBtn, editBtn, deleteBtn);
    row.appendChild(actions);

    studentsList.appendChild(row);
  });

  emptyMessage.style.display = filtered.length ? "none" : "block";

  document.getElementById("totalStudents").textContent = students.length;
  document.getElementById("pendingStudents").textContent = students.filter(
    (s) => s.status === "در انتظار تعیین سطح",
  ).length;
  document.getElementById("placedStudents").textContent = students.filter(
    (s) => s.status !== "در انتظار تعیین سطح",
  ).length;
}

function showStudent(student) {
  alert(
    `نام: ${student.firstName} ${student.lastName}\n` +
      `شماره پرونده: ${student.fileNumber}\n` +
      `کد ملی: ${student.nationalId}\n` +
      `تلفن: ${student.phone}\n` +
      `سطح: ${student.level}`,
  );
}

function editStudent(student) {
  const newPhone = prompt("شماره موبایل جدید:", student.phone);

  if (newPhone === null) return;

  if (!/^09\d{9}$/.test(normalizeDigits(newPhone))) {
    alert("شماره موبایل معتبر نیست.");
    return;
  }

  student.phone = normalizeDigits(newPhone);
  saveStudents();
  renderStudents();
}

function deleteStudent(fileNumber) {
  const confirmed = confirm("آیا از حذف این پرونده مطمئن هستید؟");

  if (!confirmed) return;

  students = students.filter((s) => s.fileNumber !== fileNumber);
  saveStudents();
  renderStudents();
}

searchInput.addEventListener("input", renderStudents);
statusFilter.addEventListener("change", renderStudents);

document.getElementById("newStudentBtn").addEventListener("click", () => {
  window.location.href = "../dashboard.html";
});

renderStudents();
