/* =====================================
   LINGUA - USER MANAGEMENT
===================================== */

// -------------------------------------
// 1. Current User & Access
// -------------------------------------

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("currentUser")) || {};
  } catch (error) {
    return {};
  }
}

const currentUser = getCurrentUser();

if (currentUser.role !== "manager") {
  alert("فقط مدیر سیستم اجازه مدیریت کاربران را دارد.");
  window.location.href = "../dashboard.html";
  throw new Error("Unauthorized access to user management.");
}

// -------------------------------------
// 2. DOM Elements
// -------------------------------------

const userForm = document.getElementById("userForm");
const usersTable = document.getElementById("usersTable");

const $ = (id) => document.getElementById(id);

// -------------------------------------
// 3. Constants
// -------------------------------------

const roleNames = {
  manager: "مدیر آموزشگاه",
  academic: "مدیر آموزشی",
  finance: "مسئول مالی",
  reception: "مسئول پذیرش",
  it: "مسئول IT",
  public_relations: "مسئول روابط عمومی و بازاریابی",
};

const allowedRoles = [
  "academic",
  "finance",
  "reception",
  "it",
  "public_relations",
];

// -------------------------------------
// 4. Storage
// -------------------------------------

function getUserAccounts() {
  try {
    const data = JSON.parse(localStorage.getItem("userAccounts"));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Error loading users:", error);
    return [];
  }
}

let users = getUserAccounts();

function saveUsers() {
  try {
    localStorage.setItem("userAccounts", JSON.stringify(users));
    return true;
  } catch (error) {
    console.error("Error saving users:", error);
    alert("ذخیره اطلاعات کاربران انجام نشد.");
    return false;
  }
}

// -------------------------------------
// 5. Helpers
// -------------------------------------

function generateUserId() {
  if (window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function normalizeUsername(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function isActive(user) {
  return user.status !== "غیرفعال";
}

function getRoleName(role) {
  return roleNames[role] || "نامشخص";
}

function refreshUsers() {
  users = getUserAccounts();
}

function normalizeUsers() {
  let changed = false;

  users = users.map((user) => {
    const updated = { ...user };

    if (!updated.id) {
      updated.id = generateUserId();
      changed = true;
    }

    if (!updated.fullName) {
      updated.fullName =
        updated.name || (updated.role === "manager" ? "مدیر آموزشگاه" : "");
      changed = true;
    }

    if (!updated.status) {
      updated.status = "فعال";
      changed = true;
    }

    return updated;
  });

  if (changed) saveUsers();
}

// -------------------------------------
// 6. Statistics
// -------------------------------------

function renderStatistics() {
  const total = users.length;
  const active = users.filter(isActive).length;
  const inactive = total - active;

  if ($("totalUsers")) {
    $("totalUsers").textContent = total.toLocaleString("fa-IR");
  }

  if ($("activeUsers")) {
    $("activeUsers").textContent = active.toLocaleString("fa-IR");
  }

  if ($("inactiveUsers")) {
    $("inactiveUsers").textContent = inactive.toLocaleString("fa-IR");
  }
}

// -------------------------------------
// 7. Render Users
// -------------------------------------

function renderUsers() {
  if (!usersTable) return;

  refreshUsers();

  const search = normalizeUsername($("userSearch")?.value);

  const filteredUsers = users.filter((user) => {
    const values = [user.fullName, user.username, getRoleName(user.role)];

    return values.some((value) => normalizeUsername(value).includes(search));
  });

  usersTable.innerHTML = "";

  filteredUsers.forEach((user) => {
    const row = document.createElement("tr");

    const values = [
      user.fullName || "-",
      user.username || "-",
      getRoleName(user.role),
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    const statusCell = document.createElement("td");
    const statusBadge = document.createElement("span");

    statusBadge.className = isActive(user) ? "status active-status" : "status";

    statusBadge.textContent = isActive(user) ? "فعال" : "غیرفعال";

    statusCell.appendChild(statusBadge);
    row.appendChild(statusCell);

    const actions = document.createElement("td");
    actions.className = "student-actions";

    const isManagerAccount = user.role === "manager";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "view-btn";
    editButton.textContent = "ویرایش";
    editButton.disabled = isManagerAccount;

    editButton.addEventListener("click", () => editUser(user.id));

    actions.appendChild(editButton);

    if (!isManagerAccount) {
      const statusButton = document.createElement("button");

      statusButton.type = "button";
      statusButton.className = "edit-btn";
      statusButton.textContent = isActive(user) ? "غیرفعال‌سازی" : "فعال‌سازی";

      statusButton.addEventListener("click", () => toggleUserStatus(user.id));

      actions.appendChild(statusButton);

      const deleteButton = document.createElement("button");

      deleteButton.type = "button";
      deleteButton.className = "delete-btn";
      deleteButton.textContent = "حذف";

      deleteButton.addEventListener("click", () => deleteUser(user.id));

      actions.appendChild(deleteButton);
    }

    row.appendChild(actions);
    usersTable.appendChild(row);
  });

  if ($("emptyUsers")) {
    $("emptyUsers").hidden = filteredUsers.length > 0;
  }

  renderStatistics();
}

// -------------------------------------
// 8. Reset Form
// -------------------------------------

function resetUserForm() {
  userForm.reset();

  $("editingUserId").value = "";
  $("userFormTitle").textContent = "ایجاد حساب کاربری جدید";
  $("saveUserBtn").textContent = "ایجاد حساب";
  $("newPassword").required = true;
  $("cancelEditBtn").hidden = true;
}

// -------------------------------------
// 9. Create / Update User
// -------------------------------------

if (userForm) {
  userForm.addEventListener("submit", function (event) {
    event.preventDefault();

    if (getCurrentUser().role !== "manager") {
      alert("اجازه انجام این عملیات را ندارید.");
      return;
    }

    refreshUsers();

    const editingId = $("editingUserId").value;
    const fullName = $("userFullName").value.trim();
    const username = $("newUsername").value.trim();
    const password = $("newPassword").value;
    const role = $("newUserRole").value;

    if (!fullName || !username || !role) {
      alert("لطفاً اطلاعات ضروری را تکمیل کنید.");
      return;
    }

    if (fullName.length > 80 || username.length > 40) {
      alert("طول نام یا نام کاربری بیشتر از حد مجاز است.");
      return;
    }

    if (!/^[a-zA-Z0-9_.-]+$/.test(username)) {
      alert("نام کاربری فقط می‌تواند شامل حروف انگلیسی، عدد و . _ - باشد.");
      return;
    }

    if (!allowedRoles.includes(role)) {
      alert("نقش انتخاب‌شده معتبر نیست.");
      return;
    }

    if (!editingId && password.length < 4) {
      alert("رمز عبور باید حداقل ۴ کاراکتر باشد.");
      return;
    }

    if (password && (password.length < 4 || password.length > 64)) {
      alert("رمز عبور باید بین ۴ تا ۶۴ کاراکتر باشد.");
      return;
    }

    const duplicate = users.find(
      (user) =>
        normalizeUsername(user.username) === normalizeUsername(username) &&
        String(user.id) !== String(editingId),
    );

    if (duplicate) {
      alert("این نام کاربری قبلاً ثبت شده است.");
      return;
    }

    if (editingId) {
      const index = users.findIndex(
        (user) => String(user.id) === String(editingId),
      );

      if (index === -1 || users[index].role === "manager") {
        alert("حساب موردنظر قابل ویرایش نیست.");
        return;
      }

      const previousUser = { ...users[index] };

      users[index] = {
        ...users[index],
        fullName,
        username,
        role,
        ...(password ? { password } : {}),
      };

      if (!saveUsers()) {
        users[index] = previousUser;
        return;
      }

      alert("اطلاعات حساب کاربری ویرایش شد.");
    } else {
      const newUser = {
        id: generateUserId(),
        fullName,
        username,
        password,
        role,
        status: "فعال",
        createdAt: new Date().toISOString(),
      };

      users.push(newUser);

      if (!saveUsers()) {
        users.pop();
        return;
      }

      alert("حساب کاربری با موفقیت ایجاد شد.");
    }

    resetUserForm();
    renderUsers();
  });
}

// -------------------------------------
// 10. Edit User
// -------------------------------------

function editUser(id) {
  refreshUsers();

  const user = users.find((item) => String(item.id) === String(id));

  if (!user || user.role === "manager") return;

  $("editingUserId").value = user.id;
  $("userFullName").value = user.fullName || "";
  $("newUsername").value = user.username || "";
  $("newPassword").value = "";
  $("newUserRole").value = user.role || "";

  $("newPassword").required = false;

  $("userFormTitle").textContent = "ویرایش حساب کاربری";
  $("saveUserBtn").textContent = "ذخیره تغییرات";
  $("cancelEditBtn").hidden = false;

  userForm.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

// -------------------------------------
// 11. Toggle User Status
// -------------------------------------

function toggleUserStatus(id) {
  refreshUsers();

  const index = users.findIndex((user) => String(user.id) === String(id));

  if (index === -1 || users[index].role === "manager") return;

  const user = users[index];

  const nextStatus = isActive(user) ? "غیرفعال" : "فعال";

  if (
    !confirm(
      `آیا از ${nextStatus === "فعال" ? "فعال‌سازی" : "غیرفعال‌سازی"} حساب ${user.username} مطمئن هستید؟`,
    )
  ) {
    return;
  }

  const previousStatus = user.status;
  user.status = nextStatus;

  if (!saveUsers()) {
    user.status = previousStatus;
    return;
  }

  renderUsers();
}

// -------------------------------------
// 12. Delete User
// -------------------------------------

function deleteUser(id) {
  refreshUsers();

  const user = users.find((item) => String(item.id) === String(id));

  if (!user || user.role === "manager") return;

  if (!confirm(`آیا از حذف حساب ${user.username} مطمئن هستید؟`)) {
    return;
  }

  const previousUsers = [...users];

  users = users.filter((item) => String(item.id) !== String(id));

  if (!saveUsers()) {
    users = previousUsers;
    return;
  }

  renderUsers();
  alert("حساب کاربری حذف شد.");
}

// -------------------------------------
// 13. Search
// -------------------------------------

const userSearch = $("userSearch");

if (userSearch) {
  userSearch.addEventListener("input", renderUsers);
}

// -------------------------------------
// 14. Cancel Edit
// -------------------------------------

const cancelEditButton = $("cancelEditBtn");

if (cancelEditButton) {
  cancelEditButton.addEventListener("click", resetUserForm);
}

// -------------------------------------
// 15. Storage Synchronization
// -------------------------------------

window.addEventListener("storage", function (event) {
  if (event.key === "userAccounts" || event.key === null) {
    renderUsers();
  }
});

// -------------------------------------
// 16. Initialize
// -------------------------------------

normalizeUsers();
renderUsers();
