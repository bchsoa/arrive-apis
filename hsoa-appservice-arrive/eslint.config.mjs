// @ts-check
import eslint from '@eslint/js';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import turboConfig from 'eslint-config-turbo/flat';

export default tseslint.config(
  {
    ignores: [
      'eslint.config.mjs',
      'node_modules/**',
      'dist/**',
      '../**/dist/**',
      '**/*.d.ts',
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  eslintPluginPrettierRecommended,
  turboConfig,
  {
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest,
      },
      sourceType: 'commonjs',
      parserOptions: {
        projectService: {
          allowDefaultProject: ['*.mjs', '*.js'],
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-floating-promises': 'warn',
      '@typescript-eslint/no-unsafe-argument': 'warn',
      '@typescript-eslint/no-unsafe-return': 'warn',
      '@typescript-eslint/no-unsafe-assignment': 'warn',
      '@typescript-eslint/no-unsafe-member-access': 'warn',
      '@typescript-eslint/no-unsafe-call': 'warn',
      '@typescript-eslint/no-unused-vars': 'error',
      // Disabled for now - requires manual code reorganization
      // '@typescript-eslint/member-ordering': [
      //   'warn',
      //   {
      //     default: {
      //       memberTypes: [
      //         // Static fields
      //         'public-static-field',
      //         'protected-static-field',
      //         'private-static-field',
      //
      //         // Instance fields
      //         'public-instance-field',
      //         'protected-instance-field',
      //         'private-instance-field',
      //
      //         // Constructors
      //         'constructor',
      //
      //         // Public methods
      //         'public-static-method',
      //         'public-instance-method',
      //
      //         // Protected methods
      //         'protected-static-method',
      //         'protected-instance-method',
      //
      //         // Private methods
      //         'private-static-method',
      //         'private-instance-method',
      //       ],
      //     },
      //   },
      // ],
      "prettier/prettier": ["error", { endOfLine: "auto" }],
    },
  },
  {
    // Disable turbo env var check for test files
    files: ['**/*.spec.ts', '**/*.test.ts'],
    rules: {
      'turbo/no-undeclared-env-vars': 'off',
    },
  },
);
