// Modo demo: controles para mostrar en vivo el cobro diario sin esperar días.
// Visible con DEMO_MODE=true o en desarrollo. Siempre detrás del candado del negocio.
export function demoModeEnabled(): boolean {
  return process.env.DEMO_MODE === "true" || process.env.NODE_ENV === "development";
}
