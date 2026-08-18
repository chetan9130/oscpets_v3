Secrets
Scan the complete codebase for any hardcoded API keys, tokens, or passwords. Use environment variables and verify that nothing sensitive is shipped into the frontend or pushed to git.

4. Dependency vulnerabilities
Run a dependency audit across the project. Identify any packages with known vulnerabilities, list their severity, and update or replace them where safe to do so.

5. Error handling & information leakage
Review all error handling across the app. Ensure users never see stack traces, internal file paths, or raw database errors - return generic messages instead, while still logging full error details server-side for debugging.

6. File upload safety
Review any file upload functionality. Confirm file type, size, and content are validated (not just the extension), uploads are stored outside the web root or in isolated storage, and uploaded files can never be executed as code.