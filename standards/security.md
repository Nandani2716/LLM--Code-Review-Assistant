# Application Security Guidelines

## 1. Credentials and Secrets
- NEVER hardcode secrets, passwords, private keys, or API tokens in code repositories.
- Load all API credentials securely using environment variables (`process.env`).

## 2. Safe Code Execution
- Avoid the use of `eval()`, `new Function()`, or similar direct string-to-code execution techniques.

## 3. Safe Inputs
- Always validate or sanitize external inputs (e.g., query params, payload data) before using them in database queries or UI rendering.

## 4. Error Logging & Exception Handling
- Never leave catch blocks empty (`catch(e) {}`). Ensure errors are logged or handled properly, preventing silent errors that obscure debugging.
