/* =====================================
   LINGUA - TEACHERS
===================================== */

// -------------------------------------
// 1. HTML Elements
// -------------------------------------

const teacherForm = document.getElementById("teacherForm");
const teachersTable = document.getElementById("teachersTable");

const teacherSearch = document.getElementById("teacherSearch");
const teacherFilter = document.getElementById("teacherFilter");

const emptyTeachers = document.getElementById("emptyTeachers");

// -------------------------------------
// 2. User Permissions
// -------------------------------------

let currentUser = null;

try {
  currentUser = JSON.parse(localStorage.getItem("currentUser"));
} catch (error) {
  currentUser = null;
}

const canManageTeachers = ["manager", "academic"].includes(currentUser?.role);

// -------------------------------------
// 3. Storage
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

let teachers = getStorageData("teachers");

function saveTeachers() {
  try {
    localStorage.setItem("teachers", JSON.stringify(teachers));
    return true;
  } catch (error) {
    console.error("Error saving teachers:", error);
    alert("ذخیره اطلاعات استاد انجام نشد.");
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
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

function getTeacherId(teacher) {
  return String(teacher.id ?? teacher.teacherId ?? teacher.nationalId ?? "");
}

// -------------------------------------
// 5. Generate Teacher Credentials
// -------------------------------------

function generateTeacherPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

  const randomValues = new Uint32Array(10);

  crypto.getRandomValues(randomValues);

  return Array.from(randomValues, (value) => chars[value % chars.length]).join(
    "",
  );
}

function generateTeacherUsername(teacherId, currentTeacher = null) {
  const baseUsername = `teacher-${teacherId}`;

  let username = baseUsername;
  let counter = 1;

  while (
    teachers.some(
      (teacher) =>
        teacher !== currentTeacher && teacher.loginUsername === username,
    )
  ) {
    username = `${baseUsername}-${counter}`;
    counter++;
  }

  return username;
}

function generateTeacherRecordId() {
  let id = Date.now();

  while (teachers.some((teacher) => String(teacher.id) === String(id))) {
    id++;
  }

  return id;
}

// -------------------------------------
// 6. Create Accounts For Old Teachers
// -------------------------------------

function ensureTeacherAccounts() {
  if (!canManageTeachers) return;

  const previousTeachers = JSON.parse(JSON.stringify(teachers));

  const newCredentials = [];
  let changed = false;

  teachers.forEach((teacher) => {
    const missingUsername = !teacher.loginUsername;
    const missingPassword = !teacher.loginPassword;

    if (!missingUsername && !missingPassword) return;

    const teacherId = getTeacherId(teacher);

    if (missingUsername) {
      teacher.loginUsername = generateTeacherUsername(teacherId, teacher);
    }

    if (missingPassword) {
      teacher.loginPassword = generateTeacherPassword();
    }

    changed = true;

    newCredentials.push({
      name: teacher.name || "بدون نام",
      username: teacher.loginUsername,
      password: teacher.loginPassword,
    });
  });

  if (!changed) return;

  if (!saveTeachers()) {
    teachers = previousTeachers;
    return;
  }

  if (newCredentials.length > 0) {
    const credentialsText = newCredentials
      .map(
        (teacher, index) =>
          `${index + 1}. ${teacher.name}\n` +
          `نام کاربری: ${teacher.username}\n` +
          `رمز عبور: ${teacher.password}`,
      )
      .join("\n\n");

    alert(
      "برای استادهای قبلی حساب ورود ایجاد شد.\n\n" +
        credentialsText +
        "\n\nاین اطلاعات را ذخیره کنید.",
    );
  }
}

// -------------------------------------
// 7. Form Reset
// -------------------------------------

function resetTeacherForm() {
  if (!teacherForm) return;

  teacherForm.reset();

  document.getElementById("teacherId").value = "";

  document.getElementById("formTitle").textContent = "ثبت استاد جدید";

  document.getElementById("submitTeacher").textContent = "ثبت استاد";
}

// -------------------------------------
// 8. Statistics
// -------------------------------------

function renderStatistics() {
  const totalElement = document.getElementById("totalTeachers");
  const activeElement = document.getElementById("activeTeachers");
  const inactiveElement = document.getElementById("inactiveTeachers");

  if (totalElement) {
    totalElement.textContent = teachers.length.toLocaleString("fa-IR");
  }

  if (activeElement) {
    activeElement.textContent = teachers
      .filter((teacher) => teacher.status === "فعال")
      .length.toLocaleString("fa-IR");
  }

  if (inactiveElement) {
    inactiveElement.textContent = teachers
      .filter((teacher) => teacher.status === "غیرفعال")
      .length.toLocaleString("fa-IR");
  }
}

// -------------------------------------
// 9. Render Teachers
// -------------------------------------

function renderTeachers() {
  if (!teachersTable) return;

  teachers = getStorageData("teachers");

  const search = normalizeText(teacherSearch?.value);
  const normalizedSearch = normalizeDigits(search);

  const filter = teacherFilter?.value || "all";

  const filtered = teachers.filter((teacher) => {
    const name = normalizeText(teacher.name);
    const nationalId = normalizeDigits(teacher.nationalId);
    const phone = normalizeDigits(teacher.phone);

    const matchesSearch =
      name.includes(search) ||
      nationalId.includes(normalizedSearch) ||
      phone.includes(normalizedSearch);

    const matchesStatus = filter === "all" || teacher.status === filter;

    return matchesSearch && matchesStatus;
  });

  teachersTable.innerHTML = "";

  if (emptyTeachers) {
    emptyTeachers.style.display = filtered.length ? "none" : "block";

    emptyTeachers.textContent = teachers.length
      ? "نتیجه‌ای برای جست‌وجوی شما پیدا نشد."
      : "هنوز استادی ثبت نشده است.";
  }

  filtered.forEach((teacher) => {
    const row = document.createElement("tr");

    const values = [
      teacher.name,
      teacher.nationalId,
      teacher.phone,
      teacher.specialty || "-",
      `${teacher.experience || 0} سال`,
      teacher.status || "-",
    ];

    values.forEach((value, index) => {
      const cell = document.createElement("td");

      if (index === 5) {
        const badge = document.createElement("span");
        badge.className = "status";
        badge.textContent = value;
        cell.appendChild(badge);
      } else {
        cell.textContent = value ?? "-";
      }

      row.appendChild(cell);
    });

    const actions = document.createElement("td");
    actions.className = "student-actions";

    if (canManageTeachers) {
      const editBtn = document.createElement("button");

      editBtn.type = "button";
      editBtn.className = "edit-btn";
      editBtn.textContent = "ویرایش";

      editBtn.addEventListener("click", () => {
        editTeacher(getTeacherId(teacher));
      });

      const deleteBtn = document.createElement("button");

      deleteBtn.type = "button";
      deleteBtn.className = "delete-btn";
      deleteBtn.textContent = "حذف";

      deleteBtn.addEventListener("click", () => {
        deleteTeacher(getTeacherId(teacher));
      });

      actions.append(editBtn, deleteBtn);
    } else {
      actions.textContent = "-";
    }

    row.appendChild(actions);
    teachersTable.appendChild(row);
  });

  renderStatistics();
}

// -------------------------------------
// 10. Validate Teacher
// -------------------------------------

function validateTeacher(name, nationalId, phone) {
  if (!name || !/^\d{10}$/.test(nationalId) || !/^09\d{9}$/.test(phone)) {
    alert("نام، کد ملی و شماره موبایل را بررسی کنید.");
    return false;
  }

  if (/^(\d)\1{9}$/.test(nationalId)) {
    alert("کد ملی معتبر نیست.");
    return false;
  }

  return true;
}

// -------------------------------------
// 11. Submit Teacher Form
// -------------------------------------

if (teacherForm) {
  teacherForm.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!canManageTeachers) {
      alert("شما اجازه مدیریت اطلاعات اساتید را ندارید.");
      return;
    }

    // Refresh data before saving
    teachers = getStorageData("teachers");

    const id = document.getElementById("teacherId").value;

    const existingTeacher = id
      ? teachers.find((item) => getTeacherId(item) === String(id))
      : null;

    if (id && !existingTeacher) {
      alert("استاد موردنظر پیدا نشد.");
      return;
    }

    const name = document.getElementById("teacherName").value.trim();

    const nationalId = normalizeDigits(
      document.getElementById("teacherNationalId").value.trim(),
    );

    const phone = normalizeDigits(
      document.getElementById("teacherPhone").value.trim(),
    );

    if (!validateTeacher(name, nationalId, phone)) return;

    const duplicate = teachers.some(
      (teacher) =>
        normalizeDigits(teacher.nationalId) === nationalId &&
        getTeacherId(teacher) !== String(id),
    );

    if (duplicate) {
      alert("این کد ملی قبلاً برای استاد دیگری ثبت شده است.");
      return;
    }

    const experienceInput = document.getElementById("teacherExperience").value;

    const rateInput = document.getElementById("teacherRate").value;

    const experienceValue = Number(experienceInput);
    const rateValue = Number(rateInput);

    if (
      (experienceInput &&
        (!Number.isFinite(experienceValue) || experienceValue < 0)) ||
      (rateInput && (!Number.isFinite(rateValue) || rateValue < 0))
    ) {
      alert("سابقه تدریس و حق‌الزحمه باید مقدار معتبر و غیرمنفی باشند.");
      return;
    }

    // -------------------------------------
    // Preserve Existing Account
    // -------------------------------------

    const teacherId = existingTeacher
      ? (existingTeacher.id ??
        existingTeacher.teacherId ??
        existingTeacher.nationalId)
      : generateTeacherRecordId();

    const loginUsername =
      existingTeacher?.loginUsername ||
      generateTeacherUsername(teacherId, existingTeacher);

    const loginPassword =
      existingTeacher?.loginPassword || generateTeacherPassword();

    const credentialsAreNew =
      !existingTeacher?.loginUsername || !existingTeacher?.loginPassword;

    // -------------------------------------
    // Create Teacher Object
    // -------------------------------------

    const teacher = {
      ...(existingTeacher || {}),

      id: teacherId,

      name,
      nationalId,
      phone,

      email: document.getElementById("teacherEmail").value.trim(),

      degree: document.getElementById("teacherDegree").value.trim(),

      experience: experienceValue || 0,

      specialty: document.getElementById("teacherSpecialty").value.trim(),

      rate: rateValue || 0,

      status: document.getElementById("teacherStatus").value,

      loginUsername,
      loginPassword,
    };

    const previousTeachers = JSON.parse(JSON.stringify(teachers));

    if (existingTeacher) {
      const index = teachers.findIndex(
        (item) => getTeacherId(item) === String(id),
      );

      teachers[index] = teacher;
    } else {
      teachers.push(teacher);
    }

    if (!saveTeachers()) {
      teachers = previousTeachers;
      return;
    }

    resetTeacherForm();
    renderTeachers();

    const successMessage = existingTeacher
      ? "اطلاعات استاد با موفقیت ویرایش شد."
      : "استاد با موفقیت ثبت شد.";

    if (credentialsAreNew) {
      alert(
        successMessage +
          "\n\nاطلاعات ورود استاد:\n\n" +
          `نام کاربری: ${loginUsername}\n` +
          `رمز عبور: ${loginPassword}\n\n` +
          "این اطلاعات را برای تحویل به استاد ذخیره کنید.",
      );
    } else {
      alert(successMessage);
    }
  });
}

// -------------------------------------
// 12. Edit Teacher
// -------------------------------------

function editTeacher(id) {
  if (!canManageTeachers) {
    alert("شما اجازه ویرایش اطلاعات را ندارید.");
    return;
  }

  const teacher = teachers.find((item) => getTeacherId(item) === String(id));

  if (!teacher) {
    alert("استاد موردنظر پیدا نشد.");
    return;
  }

  document.getElementById("teacherId").value = getTeacherId(teacher);

  document.getElementById("teacherName").value = teacher.name || "";

  document.getElementById("teacherNationalId").value = teacher.nationalId || "";

  document.getElementById("teacherPhone").value = teacher.phone || "";

  document.getElementById("teacherEmail").value = teacher.email || "";

  document.getElementById("teacherDegree").value = teacher.degree || "";

  document.getElementById("teacherExperience").value = teacher.experience ?? 0;

  document.getElementById("teacherSpecialty").value = teacher.specialty || "";

  document.getElementById("teacherRate").value = teacher.rate ?? 0;

  document.getElementById("teacherStatus").value = teacher.status || "فعال";

  document.getElementById("formTitle").textContent = "ویرایش اطلاعات استاد";

  document.getElementById("submitTeacher").textContent = "ذخیره تغییرات";

  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
}

// -------------------------------------
// 13. Delete Teacher
// -------------------------------------

function deleteTeacher(id) {
  if (!canManageTeachers) {
    alert("شما اجازه حذف استاد را ندارید.");
    return;
  }

  const teacher = teachers.find((item) => getTeacherId(item) === String(id));

  if (!teacher) {
    alert("استاد موردنظر پیدا نشد.");
    return;
  }

  const courses = getStorageData("courses");

  const hasAssignedCourses = courses.some((course) => {
    const courseTeacherId = String(course.teacherId ?? "").trim();

    const teacherId = String(teacher.id ?? "").trim();

    const legacyTeacherId = String(teacher.teacherId ?? "").trim();

    const courseTeacherName = normalizeText(course.teacher);
    const teacherName = normalizeText(teacher.name);

    const matchesId =
      courseTeacherId !== "" &&
      (courseTeacherId === teacherId ||
        (legacyTeacherId !== "" && courseTeacherId === legacyTeacherId));

    const matchesName =
      courseTeacherName !== "" &&
      teacherName !== "" &&
      courseTeacherName === teacherName;

    return matchesId || matchesName;
  });

  if (hasAssignedCourses) {
    alert(
      "این استاد به یک یا چند کلاس متصل است. ابتدا کلاس‌های او را به استاد دیگری اختصاص دهید یا وضعیت همکاری او را غیرفعال کنید.",
    );
    return;
  }

  if (!confirm("آیا از حذف این استاد مطمئن هستید؟")) {
    return;
  }

  const previousTeachers = [...teachers];

  teachers = teachers.filter((item) => getTeacherId(item) !== String(id));

  if (!saveTeachers()) {
    teachers = previousTeachers;
    return;
  }

  resetTeacherForm();
  renderTeachers();

  alert("استاد با موفقیت حذف شد.");
}

// -------------------------------------
// 14. Events
// -------------------------------------

teacherSearch?.addEventListener("input", renderTeachers);

teacherFilter?.addEventListener("change", renderTeachers);

document
  .getElementById("resetTeacher")
  ?.addEventListener("click", resetTeacherForm);

window.addEventListener("storage", (event) => {
  if (event.key === "teachers" || event.key === null) {
    teachers = getStorageData("teachers");
    renderTeachers();
  }
});

// -------------------------------------
// 15. Permissions UI
// -------------------------------------

if (!canManageTeachers && teacherForm) {
  teacherForm.style.display = "none";

  const formSection = teacherForm.closest(".content-section");

  if (formSection) {
    formSection.style.display = "none";
  }
}

// -------------------------------------
// 16. Initial Setup
// -------------------------------------

ensureTeacherAccounts();
renderTeachers();
