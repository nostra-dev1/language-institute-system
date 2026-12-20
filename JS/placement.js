/* =====================================
   LINGUA - PLACEMENT
===================================== */

// -------------------------------------
// 1. DOM Elements
// -------------------------------------

const studentSelect = document.getElementById("placementStudent");
const placementForm = document.getElementById("placementForm");
const placementTable = document.getElementById("placementTable");

const requestForm = document.getElementById("requestForm");
const requestStudent = document.getElementById("requestStudent");
const requestsTable = document.getElementById("requestsTable");

const requestSection = document.getElementById("requestSection");
const examSection = document.getElementById("examSection");

const waitingCount = document.getElementById("waitingCount");
const examCount = document.getElementById("examCount");
const levelCount = document.getElementById("levelCount");

// -------------------------------------
// 2. Current User And Permissions
// -------------------------------------

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("currentUser")) || {};
  } catch (error) {
    return {};
  }
}

const currentUser = getCurrentUser();
const role = currentUser.role;

const canManagePlacement = ["manager", "academic"].includes(role);
const canRequestPlacement = role === "reception";

// Reception sees request form.
// Academic and Manager see exam form.

if (requestSection) {
  requestSection.style.display = canRequestPlacement ? "" : "none";
}

if (examSection) {
  examSection.style.display = canManagePlacement ? "" : "none";
}

// -------------------------------------
// 3. Storage Helpers
// -------------------------------------

function getStorageData(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error(`Error loading ${key}:`, error);
    return [];
  }
}

let students = getStorageData("students");
let placements = getStorageData("placements");
let placementRequests = getStorageData("placementRequests");

function saveData() {
  try {
    localStorage.setItem("students", JSON.stringify(students));
    localStorage.setItem("placements", JSON.stringify(placements));
    localStorage.setItem(
      "placementRequests",
      JSON.stringify(placementRequests),
    );
    return true;
  } catch (error) {
    console.error("Error saving placement data:", error);
    alert("ذخیره اطلاعات با مشکل مواجه شد.");
    return false;
  }
}

// -------------------------------------
// 4. Helpers
// -------------------------------------

function getStudentName(student) {
  return (
    `${student.firstName || ""} ${student.lastName || ""}`.trim() ||
    student.name ||
    "بدون نام"
  );
}

function getStudentByFileNumber(fileNumber) {
  return students.find(
    (student) => String(student.fileNumber) === String(fileNumber),
  );
}

function refreshStorageData() {
  students = getStorageData("students");
  placements = getStorageData("placements");
  placementRequests = getStorageData("placementRequests");
}

// -------------------------------------
// 5. Load Students
// -------------------------------------

function fillStudentSelect(selectElement) {
  if (!selectElement) return;

  const previousValue = selectElement.value;

  selectElement.innerHTML = "";

  const defaultOption = document.createElement("option");
  defaultOption.value = "";
  defaultOption.textContent = "انتخاب کنید";
  selectElement.appendChild(defaultOption);

  students.forEach((student) => {
    const option = document.createElement("option");

    option.value = student.fileNumber;
    option.textContent = `${getStudentName(student)} - پرونده ${student.fileNumber}`;

    selectElement.appendChild(option);
  });

  if (
    previousValue &&
    [...selectElement.options].some((option) => option.value === previousValue)
  ) {
    selectElement.value = previousValue;
  }
}

function loadStudents() {
  refreshStorageData();

  fillStudentSelect(studentSelect);
  fillStudentSelect(requestStudent);
}

// -------------------------------------
// 6. Render Statistics
// -------------------------------------

function renderStatistics() {
  refreshStorageData();

  const waiting = placementRequests.filter(
    (request) => request.status === "در انتظار تعیین سطح",
  ).length;

  const placed = students.filter(
    (student) =>
      student.level &&
      student.level !== "تعیین‌نشده" &&
      student.status === "تعیین سطح شده",
  ).length;

  if (waitingCount) {
    waitingCount.textContent = waiting.toLocaleString("fa-IR");
  }

  if (examCount) {
    examCount.textContent = placements.length.toLocaleString("fa-IR");
  }

  if (levelCount) {
    levelCount.textContent = placed.toLocaleString("fa-IR");
  }
}

// -------------------------------------
// 7. Render Placement Requests
// -------------------------------------

function renderRequests() {
  if (!requestsTable) return;

  refreshStorageData();
  requestsTable.innerHTML = "";

  const sortedRequests = [...placementRequests].sort((a, b) =>
    String(b.createdAt || "").localeCompare(String(a.createdAt || "")),
  );

  if (sortedRequests.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 6;
    cell.textContent = "هنوز درخواستی ثبت نشده است.";
    row.appendChild(cell);
    requestsTable.appendChild(row);
    return;
  }

  sortedRequests.forEach((request) => {
    const row = document.createElement("tr");

    const values = [
      request.studentName,
      request.fileNumber,
      request.date,
      request.type,
      request.notes || "-",
      request.status,
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value ?? "-";
      row.appendChild(cell);
    });

    requestsTable.appendChild(row);
  });
}

// -------------------------------------
// 8. Render Placement History
// -------------------------------------

function renderPlacements() {
  if (!placementTable) return;

  refreshStorageData();
  placementTable.innerHTML = "";

  const sortedPlacements = [...placements].sort((a, b) =>
    String(b.date || "").localeCompare(String(a.date || "")),
  );

  if (sortedPlacements.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 6;
    cell.textContent = "هنوز نتیجه آزمونی ثبت نشده است.";
    row.appendChild(cell);
    placementTable.appendChild(row);
  } else {
    sortedPlacements.forEach((placement) => {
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
        cell.textContent = value ?? "-";
        row.appendChild(cell);
      });

      placementTable.appendChild(row);
    });
  }

  renderStatistics();
}

// -------------------------------------
// 9. Submit Placement Request
// -------------------------------------

if (requestForm) {
  requestForm.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!canRequestPlacement) {
      alert("شما اجازه ثبت درخواست تعیین سطح را ندارید.");
      return;
    }

    refreshStorageData();

    const fileNumber = String(requestStudent.value || "");
    const student = getStudentByFileNumber(fileNumber);

    if (!student) {
      alert("لطفاً یک زبان‌آموز معتبر انتخاب کنید.");
      return;
    }

    const hasPendingRequest = placementRequests.some(
      (request) =>
        String(request.fileNumber) === String(student.fileNumber) &&
        request.status === "در انتظار تعیین سطح",
    );

    if (hasPendingRequest) {
      alert("برای این زبان‌آموز قبلاً درخواست تعیین سطح ثبت شده است.");
      return;
    }

    const request = {
      id: crypto.randomUUID ? crypto.randomUUID() : `request-${Date.now()}`,

      fileNumber: student.fileNumber,
      studentName: getStudentName(student),

      date: document.getElementById("requestDate").value,
      type: document.getElementById("requestType").value,
      notes: document.getElementById("requestNotes").value.trim(),

      status: "در انتظار تعیین سطح",

      createdAt: new Date().toISOString(),
      createdBy: currentUser.username || "reception",
    };

    if (!request.date || !request.type) {
      alert("لطفاً اطلاعات الزامی درخواست را وارد کنید.");
      return;
    }

    placementRequests.push(request);

    if (!saveData()) {
      placementRequests.pop();
      return;
    }

    requestForm.reset();

    renderRequests();
    renderStatistics();

    alert("درخواست تعیین سطح با موفقیت ثبت شد.");
  });
}

// -------------------------------------
// 10. Validate Exam Result
// -------------------------------------

function validatePlacement(placement) {
  if (!placement.fileNumber) {
    alert("لطفاً یک زبان‌آموز انتخاب کنید.");
    return false;
  }

  if (
    !placement.date ||
    !placement.type ||
    !placement.level ||
    !placement.examiner
  ) {
    alert("لطفاً تمام اطلاعات الزامی را وارد کنید.");
    return false;
  }

  if (
    !Number.isFinite(placement.score) ||
    placement.score < 0 ||
    placement.score > 100
  ) {
    alert("نمره باید عددی بین صفر تا صد باشد.");
    return false;
  }

  if (!getStudentByFileNumber(placement.fileNumber)) {
    alert("زبان‌آموز انتخاب‌شده در سیستم وجود ندارد.");
    return false;
  }

  return true;
}

// -------------------------------------
// 11. Submit Exam Result
// -------------------------------------

if (placementForm) {
  placementForm.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!canManagePlacement) {
      alert("شما اجازه ثبت نتیجه تعیین سطح را ندارید.");
      return;
    }

    refreshStorageData();

    const fileNumber = String(studentSelect.value || "");
    const student = getStudentByFileNumber(fileNumber);

    if (!student) {
      alert("لطفاً یک زبان‌آموز معتبر انتخاب کنید.");
      return;
    }

    const placement = {
      id: Date.now(),
      fileNumber: student.fileNumber,
      studentName: getStudentName(student),

      date: document.getElementById("placementDate").value,
      type: document.getElementById("examType").value,
      score: Number(document.getElementById("examScore").value),
      level: document.getElementById("assignedLevel").value,

      examiner: document.getElementById("examiner").value.trim(),
      notes: document.getElementById("placementNotes").value.trim(),

      createdAt: new Date().toISOString(),
    };

    if (!validatePlacement(placement)) return;

    const oldStudents = JSON.stringify(students);
    const oldPlacements = JSON.stringify(placements);
    const oldRequests = JSON.stringify(placementRequests);

    placements.push(placement);

    student.level = placement.level;
    student.status = "تعیین سطح شده";

    // Complete pending request, if one exists.
    placementRequests = placementRequests.map((request) => {
      if (
        String(request.fileNumber) === String(student.fileNumber) &&
        request.status === "در انتظار تعیین سطح"
      ) {
        return {
          ...request,
          status: "تعیین سطح انجام شد",
          completedAt: new Date().toISOString(),
        };
      }

      return request;
    });

    if (!saveData()) {
      students = JSON.parse(oldStudents);
      placements = JSON.parse(oldPlacements);
      placementRequests = JSON.parse(oldRequests);
      return;
    }

    placementForm.reset();

    loadStudents();
    renderPlacements();
    renderRequests();

    alert("نتیجه آزمون با موفقیت ثبت شد.");
  });
}

// -------------------------------------
// 12. Storage Events
// -------------------------------------

window.addEventListener("storage", function (event) {
  if (
    event.key === "students" ||
    event.key === "placements" ||
    event.key === "placementRequests" ||
    event.key === null
  ) {
    loadStudents();
    renderPlacements();
    renderRequests();
    renderStatistics();
  }
});

// -------------------------------------
// 13. Initial Load
// -------------------------------------

loadStudents();
renderPlacements();
renderRequests();
renderStatistics();
