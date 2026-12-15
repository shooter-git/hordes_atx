import ts from 'typescript-eslint'

export default [
  ...ts.configs.recommended,
  {
    files: ['**/*.{ts,mjs}'],
    rules: {
      'no-debugger': 'error',
      'no-duplicate-imports': 'error',
      'no-constant-binary-expression': 'error',
      'no-unreachable': 'error',
      'no-self-assign': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }]
    }
  }
]
