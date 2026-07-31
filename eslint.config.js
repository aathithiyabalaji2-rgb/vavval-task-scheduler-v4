/**
 * Flat ESLint config with zero dependencies so `npm install` stays lean.
 * To enable full linting:
 *   npm i -D eslint @eslint/js typescript-eslint eslint-plugin-react-hooks
 * then extend this array with `js.configs.recommended` and the TS configs.
 */
export default [
  { ignores: ['dist', 'node_modules', '.vercel', 'coverage'] },
];
