/* =====================================
   LINGUA - FINANCE MANAGEMENT
===================================== */

// -------------------------------------
// DOM Elements
// -------------------------------------

const tuitionForm = document.getElementById("tuitionForm");
const paymentForm = document.getElementById("paymentForm");

const studentSelect = document.getElementById("tuitionStudent");
const courseSelect = document.getElementById("tuitionCourse");
const paymentTuitionSelect = document.getElementById("paymentTuition");

const $ = (id) => document.getElementById(id);

// -------------------------------------
// Load Data
// -------------------------------------

let enrollments = JSON.parse(localStorage.getItem("enrollments")) || [];
let tuitions = JSON.parse(localStorage.getItem("tuitions")) || [];
let payments = JSON.parse(localStorage.getItem("payments")) || [];

function loadFinanceData() {
  enrollments = JSON.parse(localStorage.getItem("enrollments")) || [];
  tuitions = JSON.parse(localStorage.getItem("tuitions")) || [];
  payments = JSON.parse(localStorage.getItem("payments")) || [];
}

function saveFinance() {
  localStorage.setItem("tuitions", JSON.stringify(tuitions));
  localStorage.setItem("payments", JSON.stringify(payments));
}

// -------------------------------------
// Helpers
// -------------------------------------

function formatMoney(value) {
  return Number(value || 0).toLocaleString("fa-IR");
}

function generateTrackingCode() {
  return "LG-" + Math.floor(100000 + Math.random() * 900000);
}

function getRemaining(tuition) {
  return Math.max(0, Number(tuition.amount) - Number(tuition.paid));
}

function updateTuitionStatus(tuition) {
  tuition.status =
    Number(tuition.paid) >= Number(tuition.amount) ? "تسویه‌شده" : "بدهکار";
}

// -------------------------------------
// Load Enrolled Students
// -------------------------------------

function loadStudents() {
  if (!studentSelect) return;

  loadFinanceData();

  studentSelect.innerHTML = '<option value="">انتخاب زبان‌آموز</option>';

  const uniqueStudents = new Map();

  enrollments.forEach((enrollment) => {
    const fileNumber = String(enrollment.fileNumber);

    if (!uniqueStudents.has(fileNumber)) {
      uniqueStudents.set(fileNumber, enrollment);
    }
  });

  uniqueStudents.forEach((student) => {
    const option = document.createElement("option");

    option.value = student.fileNumber;
    option.textContent = `${student.studentName} - پرونده ${student.fileNumber}`;

    studentSelect.appendChild(option);
  });
}

// -------------------------------------
// Load Courses For Selected Student
// -------------------------------------

function loadStudentCourses() {
  if (!studentSelect || !courseSelect) return;

  loadFinanceData();

  const fileNumber = studentSelect.value;

  courseSelect.innerHTML = '<option value="">انتخاب کلاس</option>';

  courseSelect.disabled = true;

  if (!fileNumber) return;

  const studentCourses = enrollments.filter(
    (enrollment) => String(enrollment.fileNumber) === String(fileNumber),
  );

  studentCourses.forEach((enrollment) => {
    const option = document.createElement("option");

    option.value = enrollment.courseId;
    option.textContent = enrollment.courseName;

    courseSelect.appendChild(option);
  });

  courseSelect.disabled = studentCourses.length === 0;
}

// -------------------------------------
// Load Unpaid Tuition Records
// -------------------------------------

function loadPaymentTuitions() {
  if (!paymentTuitionSelect) return;

  loadFinanceData();

  paymentTuitionSelect.innerHTML = '<option value="">انتخاب پرونده</option>';

  tuitions
    .filter((tuition) => getRemaining(tuition) > 0)
    .forEach((tuition) => {
      const option = document.createElement("option");

      option.value = tuition.id;

      option.textContent = `${tuition.studentName} - ${tuition.courseName} - مانده: ${formatMoney(getRemaining(tuition))}`;

      paymentTuitionSelect.appendChild(option);
    });
}

// -------------------------------------
// Register Tuition
// -------------------------------------

if (tuitionForm) {
  tuitionForm.addEventListener("submit", function (event) {
    event.preventDefault();

    loadFinanceData();

    const fileNumber = studentSelect?.value;
    const courseId = courseSelect?.value;

    const enrollment = enrollments.find(
      (item) =>
        String(item.fileNumber) === String(fileNumber) &&
        String(item.courseId) === String(courseId),
    );

    const amount = Number($("tuitionAmount")?.value);
    const plan = $("paymentPlan")?.value;

    if (
      !fileNumber ||
      !courseId ||
      !enrollment ||
      !Number.isSafeInteger(amount) ||
      amount <= 0
    ) {
      alert("اطلاعات شهریه را بررسی کنید.");
      return;
    }

    // Check duplicate tuition
    const duplicate = tuitions.some(
      (tuition) =>
        String(tuition.fileNumber) === String(fileNumber) &&
        String(tuition.courseId) === String(courseId),
    );

    if (duplicate) {
      alert("برای این زبان‌آموز و کلاس قبلاً شهریه ثبت شده است.");
      return;
    }

    let firstPayment = 0;
    let installmentCount = 1;

    if (plan === "installment") {
      installmentCount = Number($("installmentCount")?.value);

      firstPayment = Number($("firstPayment")?.value);

      if (
        !Number.isInteger(installmentCount) ||
        installmentCount < 2 ||
        installmentCount > 12 ||
        !Number.isSafeInteger(firstPayment) ||
        firstPayment < 0 ||
        firstPayment >= amount
      ) {
        alert("تعداد اقساط یا مبلغ پرداخت اولیه معتبر نیست.");
        return;
      }
    }

    const tuitionId = Date.now();

    const tuition = {
      id: tuitionId,
      fileNumber,
      studentName: enrollment.studentName,
      courseId,
      courseName: enrollment.courseName,
      amount,
      paid: firstPayment,
      plan,
      installmentCount,
      status: firstPayment >= amount ? "تسویه‌شده" : "بدهکار",
      createdAt: new Date().toISOString(),
    };

    tuitions.push(tuition);

    // Save initial payment
    if (firstPayment > 0) {
      payments.push({
        id: tuitionId + 1,
        tuitionId,
        studentName: tuition.studentName,
        amount: firstPayment,
        method: "پرداخت اولیه",
        date: new Date().toLocaleDateString("fa-IR"),
        trackingCode: generateTrackingCode(),
        description: "پرداخت اولیه شهریه",
      });
    }

    saveFinance();

    tuitionForm.reset();

    if ($("installmentFields")) {
      $("installmentFields").style.display = "none";
    }

    loadStudents();
    loadPaymentTuitions();
    renderFinance();

    alert("پرونده شهریه با موفقیت ثبت شد.");
  });
}

// -------------------------------------
// Register Payment
// -------------------------------------

if (paymentForm) {
  paymentForm.addEventListener("submit", function (event) {
    event.preventDefault();

    loadFinanceData();

    const tuitionId = paymentTuitionSelect?.value;

    const tuition = tuitions.find(
      (item) => String(item.id) === String(tuitionId),
    );

    const amount = Number($("paymentAmount")?.value);
    const method = $("paymentMethod")?.value;

    if (!tuition || !Number.isSafeInteger(amount) || amount <= 0 || !method) {
      alert("اطلاعات پرداخت معتبر نیست.");
      return;
    }

    const remaining = getRemaining(tuition);

    if (remaining <= 0) {
      alert("این شهریه قبلاً تسویه شده است.");
      return;
    }

    if (amount > remaining) {
      alert("مبلغ پرداختی بیشتر از مانده شهریه است.");
      return;
    }

    // Update tuition
    tuition.paid = Number(tuition.paid) + amount;

    updateTuitionStatus(tuition);

    // Create payment record
    payments.push({
      id: Date.now(),
      tuitionId: tuition.id,
      studentName: tuition.studentName,
      amount,
      method,
      date: new Date().toLocaleDateString("fa-IR"),
      trackingCode: generateTrackingCode(),
      description: $("paymentDescription")?.value.trim() || "",
    });

    saveFinance();

    paymentForm.reset();

    loadPaymentTuitions();
    renderFinance();

    alert("پرداخت با موفقیت ثبت شد.");
  });
}

// -------------------------------------
// Render Finance Tables
// -------------------------------------

function renderFinance() {
  loadFinanceData();

  const searchInput = $("financeSearch");
  const tuitionTable = $("tuitionTable");
  const paymentsTable = $("paymentsTable");

  if (!tuitionTable || !paymentsTable) return;

  const search = String(searchInput?.value || "")
    .trim()
    .toLowerCase();

  tuitionTable.innerHTML = "";
  paymentsTable.innerHTML = "";

  // Tuition Records
  const filtered = tuitions.filter((tuition) => {
    const studentName = String(tuition.studentName || "").toLowerCase();

    return (
      studentName.includes(search) ||
      String(tuition.fileNumber || "").includes(search)
    );
  });

  filtered.forEach((tuition) => {
    const row = document.createElement("tr");

    const remaining = getRemaining(tuition);

    const values = [
      tuition.studentName || "-",
      tuition.courseName || "-",
      formatMoney(tuition.amount),
      formatMoney(tuition.paid),
      formatMoney(remaining),
      tuition.status || "بدهکار",
    ];

    values.forEach((value, index) => {
      const cell = document.createElement("td");

      if (index === 5) {
        const badge = document.createElement("span");

        badge.className = "status";
        badge.textContent = value;

        badge.style.background = value === "تسویه‌شده" ? "#e8f5e9" : "#ffebee";

        badge.style.color = value === "تسویه‌شده" ? "#2e7d32" : "#c62828";

        cell.appendChild(badge);
      } else {
        cell.textContent = value;
      }

      row.appendChild(cell);
    });

    tuitionTable.appendChild(row);
  });

  // Payment Records
  [...payments].reverse().forEach((payment) => {
    const row = document.createElement("tr");

    [
      payment.trackingCode || "-",
      payment.studentName || "-",
      formatMoney(payment.amount),
      payment.method || "-",
      payment.date || "-",
    ].forEach((value) => {
      const cell = document.createElement("td");

      cell.textContent = value;
      row.appendChild(cell);
    });

    paymentsTable.appendChild(row);
  });

  // Empty Messages
  if ($("emptyTuition")) {
    $("emptyTuition").style.display = filtered.length ? "none" : "block";
  }

  if ($("emptyPayments")) {
    $("emptyPayments").style.display = payments.length ? "none" : "block";
  }

  // Financial Statistics
  if ($("totalTuition")) {
    $("totalTuition").textContent = formatMoney(
      tuitions.reduce((sum, tuition) => sum + Number(tuition.amount || 0), 0),
    );
  }

  if ($("totalPaid")) {
    $("totalPaid").textContent = formatMoney(
      tuitions.reduce((sum, tuition) => sum + Number(tuition.paid || 0), 0),
    );
  }

  if ($("totalDebt")) {
    $("totalDebt").textContent = formatMoney(
      tuitions.reduce((sum, tuition) => sum + getRemaining(tuition), 0),
    );
  }
}

// -------------------------------------
// Installment Fields
// -------------------------------------

if ($("paymentPlan")) {
  $("paymentPlan").addEventListener("change", function () {
    if ($("installmentFields")) {
      $("installmentFields").style.display =
        this.value === "installment" ? "grid" : "none";
    }
  });
}

// -------------------------------------
// Event Listeners
// -------------------------------------

if (studentSelect) {
  studentSelect.addEventListener("change", loadStudentCourses);
}

if ($("financeSearch")) {
  $("financeSearch").addEventListener("input", renderFinance);
}

// -------------------------------------
// Initialize Finance
// -------------------------------------

loadStudents();
loadPaymentTuitions();
renderFinance();
