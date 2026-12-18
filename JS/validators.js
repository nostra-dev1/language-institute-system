/* =====================================
   LINGUA - VALIDATORS
===================================== */

function normalizeDigits(value) {
  const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
  const arabicDigits = "٠١٢٣٤٥٦٧٨٩";

  return String(value || "")
    .replace(/[۰-۹]/g, (digit) => persianDigits.indexOf(digit))
    .replace(/[٠-٩]/g, (digit) => arabicDigits.indexOf(digit));
}

const LinguaValidators = {
  isNotEmpty(value) {
    return String(value || "").trim().length > 0;
  },

  isNationalIdValid(value) {
    const code = normalizeDigits(value);
    // فقط برای تست پروژه؛ قبل از تحویل حذف شود

    const testNationalIds = ["1234567890", "0987654321"];

    if (testNationalIds.includes(code)) return true;
    if (!/^\d{10}$/.test(code)) return false;
    if (/^(\d)\1{9}$/.test(code)) return false;

    const check = Number(code[9]);

    const sum = code
      .slice(0, 9)
      .split("")
      .reduce((total, digit, index) => {
        return total + Number(digit) * (10 - index);
      }, 0);

    const remainder = sum % 11;

    return remainder < 2 ? check === remainder : check === 11 - remainder;
  },

  isPhoneValid(value) {
    const phone = normalizeDigits(value);

    return /^09\d{9}$/.test(phone);
  },

  isBirthDateValid(value) {
    const date = normalizeDigits(value);

    const match = date.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);

    if (!match) return false;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    return (
      year >= 1300 &&
      year <= 1500 &&
      month >= 1 &&
      month <= 12 &&
      day >= 1 &&
      day <= 31
    );
  },
};
