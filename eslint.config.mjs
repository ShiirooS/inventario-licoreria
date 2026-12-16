import nx from '@nx/eslint-plugin';
import tseslint from 'typescript-eslint';

const only = (sourceTag, ...allowed) => ({
  sourceTag,
  onlyDependOnLibsWithTags: allowed.map((name) => `type:${name}`),
});

const noZustand = { name: 'zustand', message: 'Only core and hooks may use Zustand; go through hooks/adapters.' };

export default tseslint.config(
  { ignores: ['**/dist/**', '**/.next/**', '**/node_modules/**', '**/next-env.d.ts', '**/*.js', '**/*.mjs'] },
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts', '**/*.tsx'],
    plugins: { '@nx': nx },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@nx/enforce-module-boundaries': [
        'error',
        {
          allow: [],
          depConstraints: [
            only('type:api', 'contracts'),
            only('type:app', 'features', 'core', 'contracts'),
            only('type:features', 'ui-blocks', 'ui-compounds', 'ui-primitives', 'hooks', 'core', 'contracts'),
            only('type:ui-blocks', 'ui-compounds', 'ui-primitives', 'hooks', 'core', 'contracts'),
            only('type:ui-compounds', 'ui-primitives', 'hooks', 'core', 'contracts'),
            only('type:ui-primitives', 'core', 'contracts'),
            only('type:hooks', 'core', 'contracts'),
            only('type:core', 'contracts'),
            only('type:contracts', 'contracts'),
          ],
        },
      ],
    },
  },
  {
    files: ['libs/web/features/**/*.{ts,tsx}', 'apps/web/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': ['error', { paths: [noZustand] }] },
  },
  {
    files: ['libs/web/ui-*/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [noZustand],
          patterns: [
            {
              group: ['next/navigation', 'next/router', '**/i18n/use-translation'],
              message: 'ui-* receives t and navigation callbacks from the feature.',
            },
          ],
        },
      ],
    },
  },
);
