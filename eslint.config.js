// ESLint flat config for the PREIshare dashboard.
// Recommended rules only (JavaScript, typescript-eslint, React hooks).
// Run with `npm run lint`; PR CI runs the same script.
import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'

export default tseslint.config(
  {
    ignores: [
      // Build output and generated files
      '.output/**',
      '.tanstack/**',
      '.vercel/**',
      'dist/**',
      'src/routeTree.gen.ts',
      // Deno Edge Function: different runtime, excluded from tsconfig too
      'supabase/functions/**',
      // Teaching fixtures that contain errors on purpose
      'src/fixtures/*.errors.ts',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
)
