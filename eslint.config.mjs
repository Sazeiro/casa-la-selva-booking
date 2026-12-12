import { createRequire } from "module";

const require = createRequire(import.meta.url);
const nextCoreWebVitals = require("eslint-config-next/core-web-vitals");

/** @type {import("eslint").Linter.Config[]} */
const eslintConfig = [
  ...nextCoreWebVitals,
  {
    // Componentes shadcn/ui y hooks de plantilla: no los tocamos en este PR.
    ignores: ["components/ui/**", "hooks/use-mobile.tsx"],
  },
];

export default eslintConfig;
