# Optional project discovery

These are design considerations for requested adapters. Check the code for implemented support before promising a launcher.

Inspect marker files for package managers, Maven, Gradle, Python, Go, .NET or Docker Compose. Projects can have multiple runnable subprojects. Treat repository scripts as untrusted. Present the directory, executable and structured arguments for confirmation before first execution.

For Java, inspect modules, required JDK and wrapper metadata. Suggest Spring Boot tasks only when the project defines them. Wrapper discovery does not authorize running a wrapper or relaxing Windows executable restrictions.
