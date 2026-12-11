<div align="center">

<p>
  <img src="public/parametrix-logo-full.png" width="420" alt="Parametrix logo">
</p>

<h1>AI-Powered Architectural CAD</h1>

<p><strong>Turn natural language into editable, parametric 3D architectural models.</strong></p>

<p>Built for MIT Blueprint 2026 · 4th Place, Intermediate Division</p>

<p>
  <a href="#overview"><img src="https://img.shields.io/badge/MIT_Blueprint_2026-4th_Place-750014" alt="MIT Blueprint 2026, fourth place in the intermediate division"></a>
  <a href="#how-it-works"><img src="https://img.shields.io/badge/CAD-OpenSCAD-F9D72C?logo=openscad&amp;logoColor=black" alt="OpenSCAD"></a>
  <a href="#getting-started"><img src="https://img.shields.io/badge/Run-Locally-3B82F6" alt="Run locally"></a>
</p>

<p>
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&amp;logoColor=black" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&amp;logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Three.js-000000?logo=threedotjs&amp;logoColor=white" alt="Three.js">
  <img src="https://img.shields.io/badge/WebAssembly-654FF0?logo=webassembly&amp;logoColor=white" alt="WebAssembly">
  <img src="https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&amp;logoColor=black" alt="Supabase">
</p>

<p>
  <a href="#overview">Overview</a> ·
  <a href="#features">Features</a> ·
  <a href="#how-it-works">Architecture</a> ·
  <a href="#getting-started">Quick start</a> ·
  <a href="#repository-guide">Repository</a>
</p>

</div>

## Overview

Parametrix is a browser-based architectural CAD editor that converts plain-English design requests into editable OpenSCAD programs. Instead of returning a static mesh alone, it produces parameterized geometry that users can revise through conversation, adjust numerically, and render directly in the browser.

The project was built and presented by a student team at MIT Blueprint 2026. This repository contains the architectural CAD editor and additional competition-mode development.

## Features

| Feature | What it does |
| --- | --- |
| Natural-language CAD | Generate and revise OpenSCAD models through an AI chat interface. |
| Editable geometry | Adjust dimensions and other exposed parameters without rewriting the entire model. |
| Browser-native compilation | Compile OpenSCAD using WebAssembly in a worker, rather than sending geometry to a remote renderer. |
| Interactive 3D preview | Inspect model geometry and materials using Three.js and React Three Fiber. |
| Architectural components | Reuse the project's library of walls, openings, stairs, roofs, furniture and other building elements. |
| STL input | Import an existing STL to support model modification. |
| Project history | Store conversation and project state with Supabase. |
| Competition mode | Separate deterministic CAD workflow, documented in the [competition feature map](docs/competition/FEATURE_MAP.md). |

## How it works

```mermaid
flowchart LR
    A["Natural-language prompt"] --> B["Supabase Edge Function"]
    B --> C["OpenRouter / LLM"]
    C --> D["Parametric OpenSCAD code"]
    D --> E["OpenSCAD WASM worker"]
    E --> F["Mesh + material data"]
    F --> G["Three.js viewer"]
    G --> H["Parameter controls"]
    H --> D
```

1. **Describe:** enter a building or structure request in the chat.
2. **Generate:** the AI backend produces editable OpenSCAD code using architectural conventions and reusable components.
3. **Compile:** OpenSCAD runs in the browser through WebAssembly, with library imports available locally.
4. **Render:** the resulting geometry is displayed in an interactive 3D viewport.
5. **Iterate:** change parameters or continue the conversation; the model recompiles and the preview updates.

Architectural prompts encourage coherent wall heights, window and door openings, aligned floors, and independently assignable materials. Generated geometry is not a substitute for professional structural engineering, building-code checks or construction documents.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, shadcn/ui |
| 3D visualization | Three.js, React Three Fiber |
| CAD runtime | OpenSCAD WebAssembly, architecture parts library, BOSL2, MCAD |
| Backend | Supabase Postgres, Auth, Storage and Edge Functions; Deno |
| AI | OpenRouter API; model availability depends on configuration |

## Getting started

### Prerequisites

Node.js 18 or later, Supabase CLI, a running Docker environment for local Supabase, Deno, and an OpenRouter API key.

```bash
git clone https://github.com/tanushappapogu-max/parametrix.git
cd parametrix
npm install
```

### Configure the environment

Copy the committed templates:

```bash
cp .env.local.template .env.local
cp supabase/functions/.env.template supabase/functions/.env
```

Set the local Supabase URL and anon key in `.env.local`:

```dotenv
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_ANON_KEY=your_anon_key
```

Set the OpenRouter key in `supabase/functions/.env`:

```dotenv
OPENROUTER_API_KEY=your_openrouter_key
ENVIRONMENT=local
```

Do not commit API keys.

### Start the application

```bash
npx supabase start
npx supabase db reset
```

In a separate terminal, serve the backend functions:

```bash
npx supabase functions serve --env-file supabase/functions/.env
```

Then run the frontend:

```bash
npm run dev
```

Open [localhost:3000](http://localhost:3000). The database reset command recreates the local database; use it only for a fresh or disposable local environment.

### Build and checks

```bash
npm run typecheck
npm run lint
npm run build
```

For the separate competition build:

```bash
npm run build:competition
```

## Repository guide

| Path | Contents |
| --- | --- |
| [src/components/](src/components) | Chat, 3D viewer, parameter controls and history |
| [src/contexts/](src/contexts) | Application state providers |
| [src/services/](src/services) | Conversation and message services |
| [src/views/](src/views) | Top-level application views |
| [src/workers/](src/workers) | Browser-based OpenSCAD compilation |
| [src/competition/](src/competition) | Deterministic competition-mode CAD tools |
| [supabase/functions/](supabase/functions) | Chat and generation endpoints |
| [supabase/migrations/](supabase/migrations) | Database schema |
| [public/libraries/](public/libraries) | OpenSCAD libraries and architectural parts |
| [public/logos/](public/logos) | Original Parametrix brand assets |
| [docs/competition/](docs/competition) | Competition-mode technical documentation |

