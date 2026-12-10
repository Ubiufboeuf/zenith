# Zenith

[Español](https://github.com/Ubiufboeuf/zenith/blob/main/README.md) · **English**

Zenith is a business management, point-of-sale (POS), and inventory management application designed to provide a fast, comfortable, and consistent user experience.

It is part of a decoupled architecture in which [Aegis](https://github.com/Ubiufboeuf/aegis) centralizes business logic and data persistence, while Zenith handles the user interface and interaction.

The project is under active development.

## Features

- Product browsing and search, including product codes, prices, and stock levels.
- Sales registration and browsing with support for multiple currencies (UYU, USD, and EUR), VAT, discounts, and mixed payments.
- Sale draft management with local persistence, recovery, and cross-tab synchronization.
- Sale operation recovery after communication failures through idempotency.
- Dashboard with business metrics and reusable interface components.

## Tech Stack

- **Framework:** Astro and Preact
- **Language:** TypeScript
- **Styling:** Tailwind CSS and DaisyUI
- **State management:** Zustand
- **Local persistence:** IndexedDB
- **Cross-tab communication and coordination:** BroadcastChannel and Web Locks
- **Backend:** [Aegis](https://github.com/Ubiufboeuf/aegis) (REST API)

## Local Development

### 1. Clone and install dependencies

Requires Bun and a configured Aegis instance. If Node.js is used for frontend tooling, version 22.12 or later is required.

```sh
git clone --depth 1 https://github.com/Ubiufboeuf/zenith
cd zenith
bun install
```

To configure the server, follow the instructions in the [Aegis repository](https://github.com/Ubiufboeuf/aegis#readme).

### 2. Configure the environment

Create a `.env` file in the Zenith root directory:

```dotenv
PUBLIC_API_URL=http://localhost:8080
```

Make sure Aegis is running and allows the frontend origin through `ENV_ORIGINS`.

### 3. Start the frontend

```sh
bun run dev --port 5173
```

Open `http://localhost:5173` in your browser.

### 4. Tests and checks

```sh
bun test
bunx astro check
bunx eslint src tests
```

## Deployment

Zenith uses Astro's server mode with the official Vercel adapter. Aegis is deployed independently and exposes the API consumed by the frontend.

- [Zenith on Vercel](https://zenith-delta-dusky.vercel.app)
- [Aegis repository](https://github.com/Ubiufboeuf/aegis)

## License

This project is licensed under the [MIT License](https://github.com/Ubiufboeuf/zenith/blob/main/LICENSE.md).