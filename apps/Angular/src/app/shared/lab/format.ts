// Intl directamente en lugar de CurrencyPipe: el pipe arrastra el módulo común de
// @angular/common (con sus datos de locale) al chunk inicial aunque sólo lo usen rutas lazy.
const EUR = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });

export const formatEur = (value: number): string => EUR.format(value);
