/**
 * Punto de entrada con DOM (Custom Elements). Separado de `@portfolio/onboarding` para que
 * importar el motor en un servidor (SSR del host) no evalúe nada del navegador.
 */
export * from "./renderer";
export * from "./editor";
