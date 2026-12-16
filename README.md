<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://www.mgm-tp.com/global-content/cd/logos/a12/app-icons/dark/A12-Dark.svg" />
  <img src="https://www.mgm-tp.com/global-content/cd/logos/a12/app-icons/light/A12-Light.svg" height="200" alt="A12 logo" />
</picture>

# Relationship Engine & CRUD

Containing the A12 Relationship Engine & CRUD packages.

Refer to https://geta12.com/#/docs to get started with A12 development

---

## License

Parts of the A12 platform are made available under a **dual license**.
Please check the [LICENSE](./LICENSE) file for details.

---

## Getting Started

### How to Use It

#### Import & Install

To use the Relationship Engine and CRUD in your project:

```sh
npm install @com.mgmtp.a12.relationshipengine/relationshipengine-core @com.mgmtp.a12.crud/crud-core
```

---

### How to Build and Run

#### Prerequisites

| Tool                         | Version |
| ---------------------------- | ------: |
| [JDK](https://openjdk.org/)  |    `25` |
| [Node](https://nodejs.org/)  |  `22.x` |
| [pnpm](https://pnpm.io/)     |  `12.x` |
| [Gradle](https://gradle.org) |   `9.x` |

The repository ships no Gradle wrapper, so Gradle must be on your `PATH`. The A12 npm and Maven packages come from the A12 artifact repository: configure access to it for both pnpm and Gradle first.

#### How to Build

```sh
pnpm install
pnpm compile
pnpm dist
```

The documentation is written to `documentation/build/index.html` by `pnpm compile`. To preview it while editing, `pnpm --filter ./documentation dev` serves it at <http://localhost:17001> and rebuilds on change.

#### How to Test

```sh
pnpm test
pnpm testE2E:smoke
```

`pnpm testE2E:smoke` starts the server and showcase itself and runs the `@smoke`-tagged tests; `pnpm testE2E` runs the full suite.

#### How to Run

```sh
pnpm start
```

This starts the showcase at <http://localhost:17000> (legacy at `/app/`, new architecture at `/composable-app/`) and the Java dev server. The packages run from their sources, so no compile step or watcher is needed.

#### How to Lint, Format and Clean

```sh
pnpm lint
pnpm format
pnpm clean
```

---

### Documentation

- Full technical documentation is available at [GetA12.com](https://GetA12.com).
- The website also provides access to the **A12 Discourse Community Forum**.

---

**The mgm A12 Team**

[mgm technology partners GmbH](https://www.mgm-tp.com) • [Imprint](https://www.mgm-tp.com/imprint.html)
