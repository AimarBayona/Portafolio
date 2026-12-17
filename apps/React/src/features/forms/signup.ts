import { s, type Input } from "./schema";

export const ACCOUNT_TYPES = ["persona", "empresa"] as const;
export const COUNTRIES = ["CO", "ES", "MX"] as const;
export type Country = (typeof COUNTRIES)[number];

export const COUNTRY_LABEL: Record<Country, string> = { CO: "Colombia", ES: "España", MX: "México" };
/** Opciones dependientes: la región válida depende del país seleccionado. */
export const REGIONS: Record<Country, readonly string[]> = {
  CO: ["Antioquia", "Cundinamarca", "Valle del Cauca"],
  ES: ["Andalucía", "Cataluña", "Madrid"],
  MX: ["Ciudad de México", "Jalisco", "Nuevo León"],
};

export type SignupConfig = { phoneRequired: boolean };

/** El esquema se construye a partir de la configuración: el formulario es configurable. */
export function buildSignupSchema(config: SignupConfig) {
  const phone = s.string().pattern(/^\+?[\d\s-]{7,15}$/, "Teléfono: 7 a 15 dígitos, admite +, espacios y guiones");
  return s
    .object({
      email: s.string().required().email(),
      password: s
        .string()
        .required()
        .min(8)
        .pattern(/[A-Za-z]/, "Debe incluir al menos una letra")
        .pattern(/\d/, "Debe incluir al menos un número"),
      confirm: s.string().required("Repite la contraseña"),
      fullName: s.string().required().min(3).max(80),
      accountType: s.enum(ACCOUNT_TYPES),
      company: s.string().max(80),
      teamSize: s.string(),
      country: s.enum(COUNTRIES, "Selecciona un país"),
      region: s.string(),
      phone: config.phoneRequired ? phone.required() : phone,
      terms: s.boolean().isTrue("Debes aceptar las condiciones para continuar"),
    })
    .refine((v) => (v.confirm !== "" && v.confirm !== v.password ? { confirm: "Las contraseñas no coinciden" } : {}))
    .refine((v) => {
      if (v.accountType !== "empresa") return {};
      const size = s.number().int().min(1, "Al menos 1 persona").max(5000).parse(v.teamSize);
      return {
        ...(v.company.trim() === "" ? { company: "Obligatorio para empresas" } : {}),
        ...(size.ok ? {} : { teamSize: size.error }),
      };
    })
    .refine((v) => {
      const options = REGIONS[v.country as Country] as readonly string[] | undefined;
      if (!options) return {};
      return options.includes(v.region) ? {} : { region: "Selecciona una región del país elegido" };
    });
}

export type SignupSchema = ReturnType<typeof buildSignupSchema>;
export type SignupValues = Input<SignupSchema["shape"]>;
export type SignupField = keyof SignupValues;

export const INITIAL_VALUES: SignupValues = {
  email: "",
  password: "",
  confirm: "",
  fullName: "",
  accountType: "persona",
  company: "",
  teamSize: "",
  country: "",
  region: "",
  phone: "",
  terms: false,
};

export const STEPS: { title: string; fields: readonly SignupField[] }[] = [
  { title: "Cuenta", fields: ["email", "password", "confirm"] },
  { title: "Perfil", fields: ["fullName", "accountType", "company", "teamSize", "country", "region", "phone"] },
  { title: "Confirmación", fields: ["terms"] },
];

/**
 * Validación remota SIMULADA: no hay servidor. Responde tras 600 ms; los correos que
 * empiezan por "ocupado@" o "admin@" se consideran ya registrados.
 */
export function checkEmailAvailable(email: string, signal: AbortSignal): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const id = setTimeout(() => {
      const taken = /^(ocupado|admin)@/i.test(email.trim());
      resolve(taken ? "Este correo ya está registrado (validación simulada)" : null);
    }, 600);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(id);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}
