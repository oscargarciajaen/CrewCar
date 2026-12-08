import {
  REGEX_USERNAME,
  REGEX_PASSWORD,
  REGEX_EMAIL,
  REGEX_PHONE,
  validateUsername,
  validatePassword,
  validateConfirmPassword,
  validateEmail,
  validatePhone,
  validateForm,
} from './validation.js';

describe('Validaciones de registro', () => {
  describe('REGEX_USERNAME', () => {
    test.each([
      'gonza',
      'gonza_123',
      'usuario.nombre',
      'a', // 1 caracter
      'a'.repeat(20), // exactamente 20 caracteres
    ])('acepta nombres de usuario válidos: %s', (value) => {
      expect(REGEX_USERNAME.test(value)).toBe(true);
    });

    test.each([
      '', // vacío
      'a'.repeat(21), // 21 caracteres (excede el máximo)
      'usuario@', // arroba no permitida
      'usuario-1', // guion no permitido
      'usuario name', // espacio no permitido
      'usuario!', // caracter especial no permitido
    ])('rechaza nombres de usuario inválidos: %s', (value) => {
      expect(REGEX_USERNAME.test(value)).toBe(false);
    });
  });

  describe('validateUsername', () => {
    test('devuelve null para un nombre de usuario válido', () => {
      expect(validateUsername('gonza_123')).toBeNull();
      expect(validateUsername('usuario.nombre')).toBeNull();
    });

    test('devuelve error cuando está vacío', () => {
      expect(validateUsername('')).toBe('El nombre de usuario es obligatorio.');
      expect(validateUsername('   ')).toBe('El nombre de usuario es obligatorio.');
      expect(validateUsername(null)).toBe('El nombre de usuario es obligatorio.');
      expect(validateUsername(undefined)).toBe('El nombre de usuario es obligatorio.');
    });

    test('devuelve error cuando excede 20 caracteres', () => {
      expect(validateUsername('a'.repeat(21))).toBe(
        'Máximo 20 caracteres. Solo letras, números, puntos y barras bajas.'
      );
    });

    test('devuelve error con caracteres no permitidos', () => {
      expect(validateUsername('usuario@')).toBe(
        'Máximo 20 caracteres. Solo letras, números, puntos y barras bajas.'
      );
      expect(validateUsername('usuario-1')).toBe(
        'Máximo 20 caracteres. Solo letras, números, puntos y barras bajas.'
      );
    });
  });

  describe('REGEX_PASSWORD', () => {
    test.each([
      'Abcdef1!',
      'A1b2c3d4!',
      'ClaveSegura1@',
      'Prueba123#',
      'MiPass2026!',
    ])('acepta contraseñas válidas: %s', (value) => {
      expect(REGEX_PASSWORD.test(value)).toBe(true);
    });

    test.each([
      '', // vacío
      'abc', // muy corto
      'abcdefgh', // sin mayúscula, sin número, sin especial
      'ABCDEFGH', // sin minúscula, sin número, sin especial
      'Abcdefgh', // sin número, sin especial
      'Abcdefg1', // sin carácter especial
      'ABCDEFG1', // sin minúscula, sin especial
      'abcdefg1', // sin mayúscula, sin especial
      'ABCDEFG!', // sin minúscula, sin número
      'abcdefg!', // sin mayúscula, sin número
      'Abcdefgh!', // sin número
    ])('rechaza contraseñas inválidas: %s', (value) => {
      expect(REGEX_PASSWORD.test(value)).toBe(false);
    });
  });

  describe('validatePassword', () => {
    test('devuelve null para una contraseña válida', () => {
      expect(validatePassword('Abcdef1!')).toBeNull();
    });

    test('devuelve error cuando está vacía', () => {
      expect(validatePassword('')).toBe('La contraseña es obligatoria.');
      expect(validatePassword(null)).toBe('La contraseña es obligatoria.');
    });

    test.each([
      ['corta1!', 'Mínimo 8 caracteres: una mayúscula, una minúscula, un número y un carácter especial.'],
      ['ABCDEFGH', 'Mínimo 8 caracteres: una mayúscula, una minúscula, un número y un carácter especial.'],
      ['Abcdefgh', 'Mínimo 8 caracteres: una mayúscula, una minúscula, un número y un carácter especial.'],
      ['Abcdefg1', 'Mínimo 8 caracteres: una mayúscula, una minúscula, un número y un carácter especial.'],
    ])('devuelve error descriptivo para: %s', (value, expected) => {
      expect(validatePassword(value)).toBe(expected);
    });
  });

  describe('validateConfirmPassword', () => {
    test('devuelve null cuando coinciden', () => {
      expect(validateConfirmPassword('Abcdef1!', 'Abcdef1!')).toBeNull();
    });

    test('devuelve error cuando están vacías', () => {
      expect(validateConfirmPassword('', 'Abcdef1!')).toBe('Repite la contraseña.');
      expect(validateConfirmPassword(null, 'Abcdef1!')).toBe('Repite la contraseña.');
    });

    test('devuelve error cuando no coinciden', () => {
      expect(
        validateConfirmPassword('OtraPass1!', 'Abcdef1!')
      ).toBe('Las contraseñas deben coincidir.');
    });
  });

  describe('REGEX_EMAIL', () => {
    test.each([
      'usuario@dominio.com',
      'a@b.cd',
      'nombre.apellido@empresa.org',
      'usuario+etiqueta@dominio.net',
    ])('acepta correos válidos: %s', (value) => {
      expect(REGEX_EMAIL.test(value)).toBe(true);
    });

    test.each([
      '', // vacío
      'usuario@', // sin dominio
      '@dominio.com', // sin usuario
      'usuariodominio.com', // sin @
      'usuario@dominio', // sin punto en el dominio
      'usuario @dominio.com', // con espacio
    ])('rechaza correos inválidos: %s', (value) => {
      expect(REGEX_EMAIL.test(value)).toBe(false);
    });
  });

  describe('validateEmail', () => {
    test('devuelve null para un email válido', () => {
      expect(validateEmail('usuario@dominio.com')).toBeNull();
    });

    test('devuelve error cuando está vacío', () => {
      expect(validateEmail('')).toBe('El correo electrónico es obligatorio.');
      expect(validateEmail(null)).toBe('El correo electrónico es obligatorio.');
    });

    test('devuelve error para formato inválido', () => {
      expect(validateEmail('usuariodominio.com')).toBe(
        'Ingresa un correo electrónico válido.'
      );
    });
  });

  describe('REGEX_PHONE', () => {
    test.each([
      '612345678',
      '+34612345678',
      '612 345 678',
      '612-345-678',
      '(612) 345 678',
      '+1 (555) 123-4567',
    ])('acepta teléfonos válidos: %s', (value) => {
      expect(REGEX_PHONE.test(value)).toBe(true);
    });

    test.each([
      '', // vacío
      '12345', // muy corto
      'abcdefghij', // letras
      '612345678901234567890', // demasiado largo (más de 20 caracteres contando símbolos)
    ])('rechaza teléfonos inválidos: %s', (value) => {
      expect(REGEX_PHONE.test(value)).toBe(false);
    });
  });

  describe('validatePhone', () => {
    test('devuelve null para un teléfono válido', () => {
      expect(validatePhone('612345678')).toBeNull();
      expect(validatePhone('+34612345678')).toBeNull();
    });

    test('devuelve error cuando está vacío', () => {
      expect(validatePhone('')).toBe('El número de teléfono es obligatorio.');
      expect(validatePhone(null)).toBe('El número de teléfono es obligatorio.');
    });

    test('devuelve error para formato inválido', () => {
      expect(validatePhone('abc')).toBe('Ingresa un número de teléfono válido.');
    });
  });

  describe('validateForm', () => {
    const baseValid = {
      username: 'gonza_123',
      password: 'Abcdef1!',
      confirmPassword: 'Abcdef1!',
      email: 'usuario@dominio.com',
      phone: '612345678',
    };

    test('devuelve objeto vacío cuando todos los campos son válidos', () => {
      expect(validateForm(baseValid)).toEqual({});
    });

    test('detecta usuario inválido', () => {
      const result = validateForm({ ...baseValid, username: 'usuario@' });
      expect(result.username).toBeDefined();
      expect(result.password).toBeUndefined();
    });

    test('detecta contraseña inválida', () => {
      const result = validateForm({ ...baseValid, password: 'corta' });
      expect(result.password).toBeDefined();
      expect(result.username).toBeUndefined();
    });

    test('detecta contraseñas que no coinciden', () => {
      const result = validateForm({ ...baseValid, confirmPassword: 'OtraPass1!' });
      expect(result.confirmPassword).toBe('Las contraseñas deben coincidir.');
    });

    test('detecta email inválido', () => {
      const result = validateForm({ ...baseValid, email: 'noesunemail' });
      expect(result.email).toBeDefined();
    });

    test('detecta teléfono inválido', () => {
      const result = validateForm({ ...baseValid, phone: 'abc' });
      expect(result.phone).toBeDefined();
    });

    test('detecta múltiples errores a la vez', () => {
      const result = validateForm({
        username: '',
        password: '',
        confirmPassword: '',
        email: '',
        phone: '',
      });
      expect(result.username).toBeDefined();
      expect(result.password).toBeDefined();
      expect(result.confirmPassword).toBeDefined();
      expect(result.email).toBeDefined();
      expect(result.phone).toBeDefined();
      expect(Object.keys(result)).toHaveLength(5);
    });
  });
});
