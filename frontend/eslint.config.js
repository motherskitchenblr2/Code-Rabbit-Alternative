import tseslint from "@typescript-eslint/eslint-plugin";

export default [
  {
    ignores: ["dist/", "node_modules/"],
  },
  ...tseslint.configs["flat/recommended"],
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
];
