console.log("Teachers JS loaded");
function normalizeDigits(value) {
  return value
    .replace(/[۰-۹]/g, (digit) => "۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
    .replace(/[٠-٩]/g, (digit) => "٠١٢٣٤٥٦٧٨٩".indexOf(digit));
}
const teacherForm = document.getElementById("teacherForm");
const teachersTable = document.getElementById("teachersTable");

let teachers = JSON.parse(localStorage.getItem("teachers")) || [];

function saveTeachers() {
  localStorage.setItem("teachers", JSON.stringify(teachers));
}

function resetTeacherForm() {
  teacherForm.reset();
  document.getElementById("teacherId").value = "";
  document.getElementById("formTitle").textContent = "ثبت استاد جدید";
  document.getElementById("submitTeacher").textContent = "ثبت استاد";
}

function renderTeachers() {
  const search = document
    .getElementById("teacherSearch")
    .value.trim()
    .toLowerCase();
  const filter = document.getElementById("teacherFilter").value;

  const filtered = teachers.filter((teacher) => {
    const matchesSearch =
      teacher.name.toLowerCase().includes(search) ||
      teacher.nationalId.includes(search) ||
      teacher.phone.includes(search);

    const matchesStatus = filter === "all" || teacher.status === filter;

    return matchesSearch && matchesStatus;
  });

  teachersTable.innerHTML = "";

  filtered.forEach((teacher) => {
    const row = document.createElement("tr");

    const values = [
      teacher.name,
      teacher.nationalId,
      teacher.phone,
      teacher.specialty || "-",
      `${teacher.experience || 0} سال`,
      teacher.status,
    ];

    values.forEach((value, index) => {
      const cell = document.createElement("td");
      cell.textContent = value;

      if (index === 5) {
        const badge = document.createElement("span");
        badge.className = "status";
        badge.textContent = value;
        cell.textContent = "";
        cell.appendChild(badge);
      }

      row.appendChild(cell);
    });

    const actions = document.createElement("td");
    actions.className = "student-actions";

    const editBtn = document.createElement("button");
    editBtn.className = "edit-btn";
    editBtn.textContent = "ویرایش";
    editBtn.onclick = () => editTeacher(teacher.id);

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "حذف";
    deleteBtn.onclick = () => deleteTeacher(teacher.id);

    actions.append(editBtn, deleteBtn);
    row.appendChild(actions);
    teachersTable.appendChild(row);
  });

  document.getElementById("emptyTeachers").style.display = filtered.length
    ? "none"
    : "block";

  document.getElementById("totalTeachers").textContent = teachers.length;
  document.getElementById("activeTeachers").textContent = teachers.filter(
    (t) => t.status === "فعال",
  ).length;
  document.getElementById("inactiveTeachers").textContent = teachers.filter(
    (t) => t.status === "غیرفعال",
  ).length;
}

teacherForm.addEventListener("submit", function (event) {
  console.log("Form submitted");
  event.preventDefault();

  const id = document.getElementById("teacherId").value;
  const name = document.getElementById("teacherName").value.trim();
  const nationalId = normalizeDigits(
    document.getElementById("teacherNationalId").value.trim(),
  );
  const phone = normalizeDigits(
    document.getElementById("teacherPhone").value.trim(),
  );

  if (!name || !/^\d{10}$/.test(nationalId) || !/^09\d{9}$/.test(phone)) {
    alert("نام، کد ملی و شماره موبایل را بررسی کنید.");
    return;
  }

  const duplicate = teachers.some(
    (t) => t.nationalId === nationalId && String(t.id) !== id,
  );

  if (duplicate) {
    alert("این کد ملی قبلاً برای استاد دیگری ثبت شده است.");
    return;
  }

  const teacher = {
    id: id ? Number(id) : Date.now(),
    name,
    nationalId,
    phone,
    email: document.getElementById("teacherEmail").value.trim(),
    degree: document.getElementById("teacherDegree").value.trim(),
    experience: Number(document.getElementById("teacherExperience").value) || 0,
    specialty: document.getElementById("teacherSpecialty").value.trim(),
    rate: Number(document.getElementById("teacherRate").value) || 0,
    status: document.getElementById("teacherStatus").value,
  };

  if (id) {
    teachers = teachers.map((t) => (t.id === Number(id) ? teacher : t));
  } else {
    teachers.push(teacher);
  }

  saveTeachers();
  resetTeacherForm();
  renderTeachers();

  alert(id ? "اطلاعات استاد ویرایش شد." : "استاد با موفقیت ثبت شد.");
});

function editTeacher(id) {
  const teacher = teachers.find((t) => t.id === id);
  if (!teacher) return;

  document.getElementById("teacherId").value = teacher.id;
  document.getElementById("teacherName").value = teacher.name;
  document.getElementById("teacherNationalId").value = teacher.nationalId;
  document.getElementById("teacherPhone").value = teacher.phone;
  document.getElementById("teacherEmail").value = teacher.email;
  document.getElementById("teacherDegree").value = teacher.degree;
  document.getElementById("teacherExperience").value = teacher.experience;
  document.getElementById("teacherSpecialty").value = teacher.specialty;
  document.getElementById("teacherRate").value = teacher.rate;
  document.getElementById("teacherStatus").value = teacher.status;

  document.getElementById("formTitle").textContent = "ویرایش اطلاعات استاد";
  document.getElementById("submitTeacher").textContent = "ذخیره تغییرات";

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteTeacher(id) {
  if (!confirm("آیا از حذف این استاد مطمئن هستید؟")) return;

  teachers = teachers.filter((t) => t.id !== id);
  saveTeachers();
  renderTeachers();
}

document
  .getElementById("teacherSearch")
  .addEventListener("input", renderTeachers);
document
  .getElementById("teacherFilter")
  .addEventListener("change", renderTeachers);
document
  .getElementById("resetTeacher")
  .addEventListener("click", resetTeacherForm);

renderTeachers();
