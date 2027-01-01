# NEO Monitor Monorepo 🌌

A Turborepo monorepo containing the NEO Monitor web application that shows the asteroids passing Earth this week, using data from NASA's Jet Propulsion Laboratory (JPL).

![NASA/JPL data](https://img.shields.io/badge/data-NASA%2FJPL-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue)
![React](https://img.shields.io/badge/React-19-blue)
![Turborepo](https://img.shields.io/badge/Turborepo-2.3-purple)
[![CI](https://github.com/dan10gc/neo-dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/dan10gc/neo-dashboard/actions/workflows/ci.yml)
[![codecov](https://codecov.io/gh/dan10gc/neo-dashboard/branch/main/graph/badge.svg)](https://codecov.io/gh/dan10gc/neo-dashboard)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## 🚀 [Live Demo](https://neomonitor.app/)

## What's inside?

This Turborepo includes the following apps and packages:

### Apps

- **[web](./apps/web)**: React 19 + Vite web application for NEO tracking
- **[worker](./apps/worker)**: Cloudflare Worker with the close approaches API and the hourly job that gets its data from JPL. Not live yet

### Packages

- **[@neo-monitor/api-contract](./packages/api-contract)**: The API's response as a Zod schema, its types and a saved response
- **[@neo-monitor/typescript-config](./packages/typescript-config)**: Shared TypeScript configurations
- **[@neo-monitor/eslint-config](./packages/eslint-config)**: Shared ESLint configurations

## Features

- 🚨 **Alert level** - How close this week's potentially hazardous asteroids pass, from 1 to 5
- ☄️ **Every pass within 0.2 AU** - From JPL's close-approach list, checked every hour
- 🖥️ **One screen** - A command center for desktop and phones
- 🎨 **Modern UI** - Built with Tailwind CSS and Radix UI
- ⚡ **Fast builds** - Turborepo caching for instant rebuilds
- 🔄 **Monorepo architecture** - Shared code and configs
- ✅ **Fully tested** - Unit tests with Vitest

## Tech Stack

### Web App
- **Framework**: React 19 + TypeScript
- **Build Tool**: Vite 7
- **Styling**: Tailwind CSS 4
- **Data Fetching**: TanStack Query
- **UI Components**: Radix UI
- **Testing**: Vitest + React Testing Library
- **Storybook**: Component development

### Monorepo
- **Build System**: Turborepo 2.3
- **Package Manager**: npm workspaces

## Getting Started

### Prerequisites

- Node.js 24 (run `nvm use` to match `.nvmrc`) and npm

### Installation

1. Clone the repository:

```bash
git clone https://github.com/dan10gc/neo-dashboard.git
cd neo-dashboard
```

2. Install dependencies:

```bash
npm install
```

3. Set up environment variables for the web app:

```bash
cp apps/web/.env.example apps/web/.env
```

4. Set the PostHog values in `apps/web/.env`. The page doesn't start without them, but any value works in development, where analytics are off. Asteroid data needs no key.

### Development

Run the web app at http://localhost:5173, with the API behind it on saved data:

```bash
npm run dev
```

### Build

Build for production:

```bash
npm run build
```

### Other Commands

```bash
# Run tests across all apps
npm run test

# Lint, check types and run tests, in every workspace
npm run check

# Run linting
npm run lint

# Preview web app production build
npm run preview

# Run Storybook
npm run storybook
```

## Project Structure

```text
neo-dashboard/
├── apps/
│   ├── web/                    # React web application
│   │   ├── src/
│   │   │   ├── components/    # React components
│   │   │   ├── features/      # Feature modules
│   │   │   ├── hooks/         # Custom React hooks
│   │   │   ├── lib/           # Utilities and helpers
│   │   │   └── types/         # TypeScript types
│   │   ├── public/
│   │   └── package.json
│   └── worker/                 # Cloudflare Worker: API and hourly job
├── packages/
│   ├── api-contract/           # API response schema, types and a saved response
│   ├── typescript-config/      # Shared TS configs
│   └── eslint-config/          # Shared ESLint configs
├── package.json                # Root workspace config
├── turbo.json                  # Turborepo configuration
└── render.yaml                 # Render deployment config
```

## Deployment

### Render

The live site is still an older version on Render, and isn't updated any more. The current code will run on the Cloudflare Worker, which will serve the page and its API together. Render was set up with the included [render.yaml](./render.yaml) file.

## Benefits of Turborepo

- **⚡ Lightning fast builds**: Intelligent caching system
- **📦 Shared dependencies**: Install once, use everywhere
- **🔄 Parallel execution**: Run tasks across apps simultaneously
- **🎯 Task pipelines**: Define task dependencies and order
- **🚀 Optimized CI/CD**: Only build what changed

## Test Coverage

The project emphasizes comprehensive testing of business-critical code, with strategic test coverage across the application.

| Component             | Coverage                         |
| --------------------- | -------------------------------- |
| **Core Transformers** | 🟢 100% statements, 96% branches |
| **React Components**  | 🟡 Partial coverage (expanding)  |
| **Overall Project**   | 22% (actively improving)         |

**Key Testing Highlights:**

- ✅ 100% coverage on business-critical data transformation logic
- ✅ Comprehensive unit tests for column definitions, stats cards, and footer
- ✅ Page tests that use the API response produced by the Worker's tests
- ✅ Mock Service Worker (MSW) for API testing
- 🔄 Integration and E2E tests in progress

```bash
# Run tests
npm test

# Generate coverage report
npm run test:coverage
```

Test fixtures are located in `src/test/fixtures/` for consistent and realistic mock data.

## License

MIT

## Acknowledgments

- NASA's Jet Propulsion Laboratory (JPL) for providing asteroid data
- [Turborepo](https://turbo.build/) for monorepo tooling
- [shadcn/ui](https://ui.shadcn.com/) for beautiful UI components
