/* =====================================
   LINGUA - FINANCE MANAGEMENT
===================================== */

// -------------------------------------
// 1. DOM Elements
// -------------------------------------

const tuitionForm = document.getElementById("tuitionForm");
const paymentForm = document.getElementById("paymentForm");

const studentSelect = document.getElementById("tuitionStudent");
const courseSelect = document.getElementById("tuitionCourse");
const paymentTuitionSelect = document.getElementById("paymentTuition");

const $ = (id) => document.getElementById(id);

// -------------------------------------
// 2. User & Permissions
// -------------------------------------

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("currentUser")) || {};
  } catch (error) {
    return {};
  }
}

const currentUser = getCurrentUser();

const canManageFinance = ["manager", "finance"].includes(currentUser.role);

// -------------------------------------
// 3. Data Management
// -------------------------------------

let enrollments = [];
let students = [];
let tuitions = [];
let payments = [];

function getStorageData(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error(`Error loading ${key}:`, error);
    return [];
  }
}

function loadFinanceData() {
  enrollments = getStorageData("enrollments");
  students = getStorageData("students");
  tuitions = getStorageData("tuitions");
  payments = getStorageData("payments");
}

// Save both collections together.
// If saving fails, restore the previous stored values.
function saveFinance() {
  const previousTuitions = localStorage.getItem("tuitions");
  const previousPayments = localStorage.getItem("payments");

  try {
    localStorage.setItem("tuitions", JSON.stringify(tuitions));
    localStorage.setItem("payments", JSON.stringify(payments));

    return true;
  } catch (error) {
    console.error("Error saving finance data:", error);

    try {
      if (previousTuitions === null) {
        localStorage.removeItem("tuitions");
      } else {
        localStorage.setItem("tuitions", previousTuitions);
      }

      if (previousPayments === null) {
        localStorage.removeItem("payments");
      } else {
        localStorage.setItem("payments", previousPayments);
      }
    } catch (restoreError) {
      console.error("Error restoring finance data:", restoreError);
    }

    alert("ذخیره اطلاعات مالی انجام نشد.");
    return false;
  }
}

// -------------------------------------
// 4. Helpers
// -------------------------------------

function normalizeDigits(value) {
  const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
  const arabicDigits = "٠١٢٣٤٥٦٧٨٩";

  return String(value ?? "")
    .replace(/[۰-۹]/g, (digit) => persianDigits.indexOf(digit))
    .replace(/[٠-٩]/g, (digit) => arabicDigits.indexOf(digit));
}

function normalizeText(value) {
  return normalizeDigits(value)
    .trim()
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک");
}

function parseMoney(value) {
  const normalized = normalizeDigits(value).replace(/,/g, "").trim();

  if (!/^\d+$/.test(normalized)) {
    return NaN;
  }

  const amount = Number(normalized);

  return Number.isSafeInteger(amount) ? amount : NaN;
}

function formatMoney(value) {
  const amount = Number(value);

  return Number.isFinite(amount) ? amount.toLocaleString("fa-IR") : "۰";
}

function generateTrackingCode() {
  let code;

  do {
    code = `LG-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
  } while (payments.some((payment) => payment.trackingCode === code));

  return code;
}

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function getTodayDate() {
  return new Intl.DateTimeFormat("fa-IR").format(new Date());
}

function getPersianYearMonth(date) {
  const parts = new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;

  return `${normalizeDigits(year)}-${normalizeDigits(month).padStart(2, "0")}`;
}

function getPaymentYearMonth(payment) {
  // New transactions have an exact ISO timestamp.
  if (payment.createdAt) {
    const date = new Date(payment.createdAt);

    if (!Number.isNaN(date.getTime())) {
      return getPersianYearMonth(date);
    }
  }

  // Compatibility with older transactions.
  const normalizedDate = normalizeDigits(payment.date || "");
  const match = normalizedDate.match(/(\d{4})[\/-](\d{1,2})/);

  if (!match) return null;

  return `${match[1]}-${match[2].padStart(2, "0")}`;
}

function getStudentName(fileNumber, fallback = "", studentId = null) {
  const student = students.find((item) =>
    studentId && item.id
      ? String(item.id) === String(studentId)
      : String(item.fileNumber) === String(fileNumber),
  );

  if (student) {
    return `${student.firstName || ""} ${student.lastName || ""}`.trim();
  }

  return fallback || "-";
}

// -------------------------------------
// 5. Payment Calculations
// -------------------------------------

function getPaidAmount(tuition) {
  const recordedPayments = payments
    .filter((payment) => String(payment.tuitionId) === String(tuition.id))
    .reduce((sum, payment) => {
      const amount = Number(payment.amount);
      return sum + (Number.isFinite(amount) && amount > 0 ? amount : 0);
    }, 0);

  // Keep compatibility with existing tuition records.
  // Older records may have a paid amount without matching transactions.
  return Math.max(Number(tuition.paid) || 0, recordedPayments);
}

function getRemaining(tuition) {
  const amount = Number(tuition.amount) || 0;

  return Math.max(0, amount - getPaidAmount(tuition));
}

function updateTuitionStatus(tuition) {
  tuition.paid = getPaidAmount(tuition);

  tuition.status =
    tuition.paid >= Number(tuition.amount) ? "تسویه‌شده" : "بدهکار";
}

// -------------------------------------
// 6. Load Enrolled Students
// -------------------------------------

function loadStudents() {
  if (!studentSelect) return;

  loadFinanceData();

  const previousValue = studentSelect.value;

  studentSelect.innerHTML = '<option value="">انتخاب زبان‌آموز</option>';

  const uniqueStudents = new Map();

  enrollments.forEach((enrollment) => {
    const fileNumber = String(enrollment.fileNumber || "");

    if (!fileNumber || uniqueStudents.has(fileNumber)) return;

    uniqueStudents.set(fileNumber, enrollment);
  });

  uniqueStudents.forEach((enrollment) => {
    const option = document.createElement("option");

    option.value = enrollment.fileNumber;
    option.textContent = `${getStudentName(enrollment.fileNumber, enrollment.studentName)} - پرونده ${enrollment.fileNumber}`;

    studentSelect.appendChild(option);
  });

  if (
    [...studentSelect.options].some((option) => option.value === previousValue)
  ) {
    studentSelect.value = previousValue;
  }
}

// -------------------------------------
// 7. Load Courses For Selected Student
// -------------------------------------

function loadStudentCourses() {
  if (!studentSelect || !courseSelect) return;

  loadFinanceData();

  const fileNumber = studentSelect.value;
  const previousValue = courseSelect.value;

  courseSelect.innerHTML = '<option value="">انتخاب کلاس</option>';

  courseSelect.disabled = true;

  if (!fileNumber) return;

  const studentCourses = enrollments.filter(
    (enrollment) => String(enrollment.fileNumber) === String(fileNumber),
  );

  const uniqueCourses = new Map();

  studentCourses.forEach((enrollment) => {
    const courseId = String(enrollment.courseId);

    if (!courseId || uniqueCourses.has(courseId)) return;

    uniqueCourses.set(courseId, enrollment);
  });

  uniqueCourses.forEach((enrollment) => {
    const option = document.createElement("option");

    option.value = enrollment.courseId;
    option.textContent = enrollment.courseName || "کلاس بدون نام";

    courseSelect.appendChild(option);
  });

  courseSelect.disabled = uniqueCourses.size === 0;

  if (
    [...courseSelect.options].some((option) => option.value === previousValue)
  ) {
    courseSelect.value = previousValue;
  }
}

// -------------------------------------
// 8. Load Unpaid Tuition Records
// -------------------------------------

function loadPaymentTuitions() {
  if (!paymentTuitionSelect) return;

  loadFinanceData();

  const previousValue = paymentTuitionSelect.value;

  paymentTuitionSelect.innerHTML = '<option value="">انتخاب پرونده</option>';

  tuitions
    .filter((tuition) => getRemaining(tuition) > 0)
    .forEach((tuition) => {
      const option = document.createElement("option");

      option.value = tuition.id;

      option.textContent = `${tuition.studentName} - ${tuition.courseName} - مانده: ${formatMoney(getRemaining(tuition))}`;

      paymentTuitionSelect.appendChild(option);
    });

  if (
    [...paymentTuitionSelect.options].some(
      (option) => option.value === previousValue,
    )
  ) {
    paymentTuitionSelect.value = previousValue;
  }
}

// -------------------------------------
// 9. Register Tuition
// -------------------------------------

if (tuitionForm) {
  tuitionForm.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!canManageFinance) {
      alert("شما اجازه ثبت شهریه را ندارید.");
      return;
    }

    loadFinanceData();

    const fileNumber = studentSelect?.value;
    const courseId = courseSelect?.value;

    const enrollment = enrollments.find(
      (item) =>
        String(item.fileNumber) === String(fileNumber) &&
        String(item.courseId) === String(courseId),
    );

    const amount = parseMoney($("tuitionAmount")?.value);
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

    if (!["full", "installment"].includes(plan)) {
      alert("روش پرداخت معتبر نیست.");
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
      installmentCount = parseMoney($("installmentCount")?.value);

      firstPayment = parseMoney($("firstPayment")?.value);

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

    const tuitionId = generateId();
    const tuition = {
      id: tuitionId,

      enrollmentId: enrollment.id,
      studentId: enrollment.studentId || null,

      fileNumber,
      studentName: getStudentName(
        fileNumber,
        enrollment.studentName,
        enrollment.studentId,
      ),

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

    // Save initial payment as a separate transaction.
    if (firstPayment > 0) {
      payments.push({
        id: generateId(),
        tuitionId,
        studentName: tuition.studentName,
        amount: firstPayment,
        method: "پرداخت اولیه",
        date: getTodayDate(),
        createdAt: new Date().toISOString(),
        trackingCode: generateTrackingCode(),
        createdAt: new Date().toISOString(),
        description: "پرداخت اولیه شهریه",
      });
    }

    if (!saveFinance()) {
      tuitions.pop();

      if (firstPayment > 0) {
        payments.pop();
      }

      return;
    }

    tuitionForm.reset();

    if ($("installmentFields")) {
      $("installmentFields").style.display = "none";
    }

    if (courseSelect) {
      courseSelect.innerHTML =
        '<option value="">ابتدا زبان‌آموز را انتخاب کنید</option>';
      courseSelect.disabled = true;
    }

    loadStudents();
    loadPaymentTuitions();
    renderFinance();

    alert("پرونده شهریه با موفقیت ثبت شد.");
  });
}

// -------------------------------------
// 10. Register Payment
// -------------------------------------

if (paymentForm) {
  paymentForm.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!canManageFinance) {
      alert("شما اجازه ثبت پرداخت را ندارید.");
      return;
    }

    loadFinanceData();

    const tuitionId = paymentTuitionSelect?.value;

    const tuition = tuitions.find(
      (item) => String(item.id) === String(tuitionId),
    );

    const amount = parseMoney($("paymentAmount")?.value);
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

    const previousPaid = tuition.paid;

    tuition.paid = getPaidAmount(tuition) + amount;
    updateTuitionStatus(tuition);

    const payment = {
      id: generateId(),

      tuitionId: tuition.id,
      enrollmentId: tuition.enrollmentId || null,
      studentId: tuition.studentId || null,

      studentName: tuition.studentName,

      amount,
      method,
      date: getTodayDate(),

      trackingCode: generateTrackingCode(),

      description: $("paymentDescription")?.value.trim() || "",
    };

    payments.push(payment);

    if (!saveFinance()) {
      tuition.paid = previousPaid;
      payments.pop();
      return;
    }

    paymentForm.reset();

    loadPaymentTuitions();
    renderFinance();

    alert("پرداخت با موفقیت ثبت شد.");
  });
}

// -------------------------------------
// 10.5. Financial Reports
// -------------------------------------

function renderFinancialReports() {
  const reportSection = $("financeReports");

  if (!reportSection) return;

  if (!canManageFinance) {
    reportSection.style.display = "none";
    return;
  }

  reportSection.style.display = "block";

  // Current Persian month
  const currentMonth = getPersianYearMonth(new Date());

  const monthLabel = new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "long",
  }).format(new Date());

  if ($("reportMonth")) {
    $("reportMonth").textContent = monthLabel;
  }

  // Monthly income
  const monthlyIncome = payments
    .filter((payment) => getPaymentYearMonth(payment) === currentMonth)
    .reduce((sum, payment) => {
      const amount = Number(payment.amount);

      return sum + (Number.isFinite(amount) && amount > 0 ? amount : 0);
    }, 0);

  if ($("monthlyIncome")) {
    $("monthlyIncome").textContent = formatMoney(monthlyIncome);
  }

  // Income grouped by course
  const courseReports = new Map();

  tuitions.forEach((tuition) => {
    const courseId = String(
      tuition.courseId || tuition.courseName || "unknown",
    );

    if (!courseReports.has(courseId)) {
      courseReports.set(courseId, {
        courseName: tuition.courseName || "کلاس بدون نام",
        totalTuition: 0,
        totalPaid: 0,
        totalDebt: 0,
      });
    }

    const report = courseReports.get(courseId);

    report.totalTuition += Number(tuition.amount) || 0;
    report.totalPaid += getPaidAmount(tuition);
    report.totalDebt += getRemaining(tuition);
  });

  const classTable = $("incomeByClassTable");

  if (classTable) {
    classTable.innerHTML = "";

    courseReports.forEach((report) => {
      const row = document.createElement("tr");

      [
        report.courseName,
        formatMoney(report.totalTuition),
        formatMoney(report.totalPaid),
        formatMoney(report.totalDebt),
      ].forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      });

      classTable.appendChild(row);
    });
  }

  if ($("emptyClassReports")) {
    $("emptyClassReports").style.display = courseReports.size
      ? "none"
      : "block";
  }

  // Debtors report
  const debtorsTable = $("debtorsTable");

  const debtors = tuitions.filter((tuition) => getRemaining(tuition) > 0);

  if (debtorsTable) {
    debtorsTable.innerHTML = "";

    debtors.forEach((tuition) => {
      const row = document.createElement("tr");

      const values = [
        tuition.studentName || "-",
        tuition.fileNumber || "-",
        tuition.courseName || "-",
        formatMoney(tuition.amount),
        formatMoney(getPaidAmount(tuition)),
        formatMoney(getRemaining(tuition)),
      ];

      values.forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      });

      debtorsTable.appendChild(row);
    });
  }

  if ($("emptyDebtors")) {
    $("emptyDebtors").style.display = debtors.length ? "none" : "block";
  }
}

// -------------------------------------
// 11. Render Finance Tables
// -------------------------------------

function renderFinance() {
  loadFinanceData();

  const searchInput = $("financeSearch");
  const tuitionTable = $("tuitionTable");
  const paymentsTable = $("paymentsTable");

  if (!tuitionTable || !paymentsTable) return;

  const search = normalizeText(searchInput?.value || "");

  tuitionTable.innerHTML = "";
  paymentsTable.innerHTML = "";

  // Tuition Records
  const filtered = tuitions.filter((tuition) => {
    const studentName = normalizeText(tuition.studentName);
    const fileNumber = normalizeText(tuition.fileNumber);
    const courseName = normalizeText(tuition.courseName);

    return (
      studentName.includes(search) ||
      fileNumber.includes(search) ||
      courseName.includes(search)
    );
  });

  filtered.forEach((tuition) => {
    const row = document.createElement("tr");

    const paid = getPaidAmount(tuition);
    const remaining = getRemaining(tuition);

    const status = remaining === 0 ? "تسویه‌شده" : "بدهکار";

    const values = [
      tuition.studentName || "-",
      tuition.courseName || "-",
      formatMoney(tuition.amount),
      formatMoney(paid),
      formatMoney(remaining),
      status,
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
  const totalAmount = tuitions.reduce(
    (sum, tuition) => sum + (Number(tuition.amount) || 0),
    0,
  );

  const totalPaidAmount = tuitions.reduce(
    (sum, tuition) => sum + getPaidAmount(tuition),
    0,
  );

  const totalDebtAmount = tuitions.reduce(
    (sum, tuition) => sum + getRemaining(tuition),
    0,
  );

  if ($("totalTuition")) {
    $("totalTuition").textContent = formatMoney(totalAmount);
  }

  if ($("totalPaid")) {
    $("totalPaid").textContent = formatMoney(totalPaidAmount);
  }

  if ($("totalDebt")) {
    $("totalDebt").textContent = formatMoney(totalDebtAmount);
  }
  renderFinancialReports();
}

// -------------------------------------
// 12. Installment Fields
// -------------------------------------

if ($("paymentPlan")) {
  $("paymentPlan").addEventListener("change", function () {
    const installmentFields = $("installmentFields");

    if (installmentFields) {
      installmentFields.style.display =
        this.value === "installment" ? "grid" : "none";
    }
  });
}

// -------------------------------------
// 13. Event Listeners
// -------------------------------------

if (studentSelect) {
  studentSelect.addEventListener("change", loadStudentCourses);
}

if ($("financeSearch")) {
  $("financeSearch").addEventListener("input", renderFinance);
}

// -------------------------------------
// 14. Storage Synchronization
// -------------------------------------

window.addEventListener("storage", function (event) {
  if (
    ["enrollments", "students", "tuitions", "payments", null].includes(
      event.key,
    )
  ) {
    loadStudents();
    loadStudentCourses();
    loadPaymentTuitions();
    renderFinance();
  }
});

// -------------------------------------
// 15. Initialize Finance
// -------------------------------------

if (!canManageFinance) {
  if (tuitionForm) tuitionForm.style.display = "none";
  if (paymentForm) paymentForm.style.display = "none";
  if ($("financeReports")) $("financeReports").style.display = "none";

  alert("شما اجازه ثبت و مدیریت امور مالی را ندارید.");
} else {
  loadFinanceData();
  loadStudents();
  loadPaymentTuitions();
  renderFinance();
}
