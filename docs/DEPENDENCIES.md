# Dependency update policy

- Dependabot opens one grouped weekly PR for minor and patch updates, and one for GitHub Actions.
- Major upgrades of core packages (Next.js, React, Prisma, Zod, Tailwind, ESLint, TypeScript, framer-motion,
  bcryptjs) are ignored by Dependabot on purpose. They are planned migrations: read the release notes,
  upgrade one package at a time on a feature branch, fix what breaks, run the full CI suite, then merge.
  Remove the package's `ignore` entry in `.github/dependabot.yml` only when scheduling that upgrade.
- Packages that must move together: `next` + `eslint-config-next`; `prisma` + `@prisma/client`;
  `bcryptjs` + `@types/bcryptjs`.
- Security advisories are the exception: Dependabot security updates and `npm audit --audit-level=high`
  in CI mean a high or critical vulnerability is fixed promptly, even across a major version, after review.
- Never merge a dependency PR whose CI is red. If `main` itself is red, fix `main` first.
