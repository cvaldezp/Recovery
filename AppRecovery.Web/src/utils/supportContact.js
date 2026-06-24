const STUDENT_DOMAIN = 'estud.usfq.edu.ec';

const STUDENT_CONTACT = { label: 'la Oficina de Registro', email: 'registro@usfq.edu.ec' };
const EMPLOYEE_CONTACT = { label: 'RRHH', email: 'archivorh@usfq.edu.ec' };

function isStudentAccount(account) {
  return account?.email?.toLowerCase().endsWith('@' + STUDENT_DOMAIN) ?? false;
}

export function getSupportContactMessage(accounts) {
  const withEmail = (accounts ?? []).filter(a => !!a?.email);

  if (withEmail.length === 0) {
    return { type: 'employee', contacts: [EMPLOYEE_CONTACT], isMixed: false };
  }

  const hasStudent = withEmail.some(isStudentAccount);
  const hasEmployee = withEmail.some(a => !isStudentAccount(a));

  if (hasStudent && hasEmployee) {
    return { type: 'mixed', contacts: [STUDENT_CONTACT, EMPLOYEE_CONTACT], isMixed: true };
  }
  if (hasStudent) {
    return { type: 'student', contacts: [STUDENT_CONTACT], isMixed: false };
  }
  return { type: 'employee', contacts: [EMPLOYEE_CONTACT], isMixed: false };
}
