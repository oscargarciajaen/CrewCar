// Expresiones regulares de validación
export const REGEX_USERNAME = /^[a-zA-Z0-9_.]{1,20}$/;
export const REGEX_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z\d]).{8,}$/;
export const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const REGEX_PHONE = /^\+?[\d\s\-()]{7,20}$/;

/**
 * Valida el nombre de usuario.
 * Reglas: obligatorio, máximo 20 caracteres, solo letras, números, puntos y barras bajas.
 */
export function validateUsername(value) {
  if (!value || value.trim() === '') {
    return 'El nombre de usuario es obligatorio.';
  }
  if (!REGEX_USERNAME.test(value)) {
    return 'Máximo 20 caracteres. Solo letras, números, puntos y barras bajas.';
  }
  return null;
}

/**
 * Valida la contraseña.
 * Reglas: mínimo 8 caracteres, al menos una mayúscula, una minúscula, un número y un carácter especial.
 */
export function validatePassword(value) {
  if (!value || value.trim() === '') {
    return 'La contraseña es obligatoria.';
  }
  if (!REGEX_PASSWORD.test(value)) {
    return 'Mínimo 8 caracteres: una mayúscula, una minúscula, un número y un carácter especial.';
  }
  return null;
}

/**
 * Valida que la confirmación de contraseña coincida con la contraseña principal.
 */
export function validateConfirmPassword(value, password) {
  if (!value || value.trim() === '') {
    return 'Repite la contraseña.';
  }
  if (value !== password) {
    return 'Las contraseñas deben coincidir.';
  }
  return null;
}

/**
 * Valida el correo electrónico.
 */
export function validateEmail(value) {
  if (!value || value.trim() === '') {
    return 'El correo electrónico es obligatorio.';
  }
  if (!REGEX_EMAIL.test(value)) {
    return 'Ingresa un correo electrónico válido.';
  }
  return null;
}

/**
 * Valida el número de teléfono.
 * Reglas: 7 a 15 dígitos, opcional signo +, espacios, paréntesis y guiones.
 */
export function validatePhone(value) {
  if (!value || value.trim() === '') {
    return 'El número de teléfono es obligatorio.';
  }
  if (!REGEX_PHONE.test(value)) {
    return 'Ingresa un número de teléfono válido.';
  }
  return null;
}

/**
 * Valida todos los campos del formulario de registro.
 * Devuelve un objeto con los errores por campo (solo los que fallan) o un objeto vacío si todo es válido.
 */
export function validateForm({ username, password, confirmPassword, email, phone }) {
  const errors = {};

  const usernameError = validateUsername(username);
  if (usernameError) errors.username = usernameError;

  const passwordError = validatePassword(password);
  if (passwordError) errors.password = passwordError;

  const confirmPasswordError = validateConfirmPassword(confirmPassword, password);
  if (confirmPasswordError) errors.confirmPassword = confirmPasswordError;

  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;

  const phoneError = validatePhone(phone);
  if (phoneError) errors.phone = phoneError;

  return errors;
}
