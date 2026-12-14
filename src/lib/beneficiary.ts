// Titular de la cuenta donde caen los cobros, tal como lo muestra el banco de quien paga.
// En la demo es la cuenta de prueba de pey; con la CLABE propia basta cambiar PEY_BENEFICIARY_NAME.
export function beneficiaryName(): string | null {
  return process.env.PEY_BENEFICIARY_NAME?.trim() || null;
}
