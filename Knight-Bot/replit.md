# Knight Bot - WhatsApp Bot Control Panel

## Overview

Knight Bot is a WhatsApp bot management application with a cyberpunk-themed web dashboard. The system allows users to control a WhatsApp bot built on the Baileys library, providing real-time status monitoring, QR code authentication, log viewing, and configuration management. The application follows a full-stack TypeScript architecture with a React frontend and Express backend, using PostgreSQL for persistent storage.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight alternative to React Router)
- **State Management**: TanStack React Query for server state, with polling for real-time updates
- **Styling**: Tailwind CSS with a custom cyberpunk theme (neon green/cyan on deep black)
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Fonts**: Orbitron (display), Rajdhani (body), JetBrains Mono (monospace)
- **Build Tool**: Vite with path aliases (@/ for client/src, @shared/ for shared)

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **WhatsApp Integration**: @whiskeysockets/baileys library for WhatsApp Web API
- **Bot Management**: Singleton BotManager class handling connection lifecycle, QR code generation, and message handling
- **API Design**: RESTful endpoints defined in shared/routes.ts with Zod validation
- **Session Storage**: File-based auth state in ./session directory

### Data Storage
- **Database**: PostgreSQL with Drizzle ORM
- **Schema**: Two tables - `bot_settings` (configuration) and `logs` (activity logs)
- **Migrations**: Managed via drizzle-kit with `db:push` command

### Key Design Patterns
- **Shared Types**: Schema and route definitions shared between frontend and backend via @shared/ alias
- **Type-Safe API**: Zod schemas for request/response validation
- **Polling Pattern**: Frontend polls /api/bot/status and /api/bot/logs every 2 seconds for real-time updates
- **Storage Abstraction**: DatabaseStorage class implements IStorage interface for data operations

### API Structure
- `GET /api/bot/status` - Returns bot status, QR code, and uptime
- `POST /api/bot/action` - Execute actions: start, stop, restart, logout
- `GET /api/bot/logs` - Retrieve activity logs
- `GET /api/settings` - Get bot configuration
- `PATCH /api/settings` - Update bot configuration

## External Dependencies

### Core Services
- **PostgreSQL Database**: Required for storing bot settings and logs (DATABASE_URL environment variable)
- **WhatsApp Web**: Bot connects to WhatsApp via Baileys library using multi-device authentication

### Third-Party Libraries
- **@whiskeysockets/baileys**: WhatsApp Web API client (handles QR pairing, message sending/receiving)
- **pino**: Lightweight logging for Baileys
- **react-qr-code**: QR code display for WhatsApp pairing
- **framer-motion**: Animations for the cyberpunk UI
- **date-fns**: Date formatting utilities

### Development Tools
- **Vite**: Frontend build and dev server with HMR
- **esbuild**: Production bundling for server
- **Drizzle Kit**: Database schema management

### Replit-Specific Integrations
- **@replit/vite-plugin-runtime-error-modal**: Error overlay during development
- **@replit/vite-plugin-cartographer**: Development tooling (dev only)
- **@replit/vite-plugin-dev-banner**: Development banner (dev only)