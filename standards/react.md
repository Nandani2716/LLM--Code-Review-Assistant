# React Coding Standards

## 1. Variable Declarations
- Use block-scoped variable declarations (`const` or `let`).
- NEVER use `var` to declare variables, as it can cause scope-hoisting anomalies.

## 2. React Hooks
- Always specify complete dependency arrays in `useEffect`, `useCallback`, and `useMemo`.
- Avoid nesting hooks or invoking them inside conditional statements.

## 3. Styling Guidelines
- Use structured external CSS stylesheets, classes, or CSS Modules.
- Avoid inline styling `style={{ ... }}` for static properties to keep markup clean.

## 4. UI Elements
- Ensure all interactive elements have unique, accessible IDs or names for testability.
