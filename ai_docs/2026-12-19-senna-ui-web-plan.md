# Senna-UI Web App Implementation Plan

> **For Claude:** Use `/essentials-execute` to implement this plan task-by-task.

**Goal:** Build a web UI for individual vehicle sellers to log in, review and manage their vehicles (images, info, specs) communicating with Senna-API (REST) and Senna-Catalog (GraphQL).

**Architecture:** React 19 SPA with file-based routing via React Router 7. REST calls go to Senna-API via a typed fetch client managed by TanStack Query. Catalog lookups use Apollo Client over GraphQL. Auth state lives in a Zustand store persisted to localStorage (same pattern as Senna-Web).

**Tech Stack:**
- React 19 + Vite 6 + TypeScript 5
- Tailwind CSS v4 (PostCSS plugin)
- React Router 7 (`createBrowserRouter`)
- Zustand 5 (auth store, persisted)
- TanStack Query v5 (REST server state)
- Apollo Client v3 (Catalog GraphQL)
- React Hook Form + Zod (forms)
- Radix UI (accessible primitives)
- Lucide React (icons)
- Vitest + Testing Library (unit tests)

**Wiring Manifest:**
| Interface | Implementation | Registration |
|-----------|----------------|--------------|
| REST API calls | `src/api/client.ts` → `apiClient()` | Imported directly by TanStack Query `queryFn` |
| GraphQL (Catalog) | `src/catalog/apolloClient.ts` | `ApolloProvider` in `main.tsx` |
| Auth state | `src/stores/authStore.ts` | `useAuthStore()` hook throughout |
| Server state | TanStack Query hooks in feature modules | `QueryClientProvider` in `main.tsx` |
| Protected routes | `src/components/auth/ProtectedRoute.tsx` | Wraps `/dashboard` route in `router.tsx` |

**Regression Hotspots:**
- JWT decode/expiry check must match Senna-API's JWT claims (`user_id`, `user_type`, `exp`) — see `Senna-Web/src/stores/authStore.ts`
- Image upload is `multipart/form-data` with `image_type` field required — see `Senna-API/internal/server/handlers/vehicle_image_handler.go:27`
- Catalog API and Senna-API both default to port 8080; Catalog must run on 8081 locally

---

## Ecosystem Reference

### Senna-API (REST) — `http://localhost:8080`

```
# Auth (no JWT required)
POST /api/v1/auth/login          body: { email, password }         → { token }
POST /api/v1/auth/register       body: { email, username, password, first_name, last_name } → { token }

# Individual user (Bearer JWT, user_type="individual")
GET    /api/v1/my/profile
GET    /api/v1/my/vehicles
POST   /api/v1/my/vehicles
GET    /api/v1/my/vehicles/:id
PUT    /api/v1/my/vehicles/:id
DELETE /api/v1/my/vehicles/:id

# Images
GET    /api/v1/vehicles/:id/images                       (public, no auth)
POST   /api/v1/my/vehicles/:id/images                    multipart: image_type, file, alt_text, display_order
DELETE /api/v1/my/vehicles/:id/images/:imageId           (auth required)

# Shotlist
GET    /api/v1/shotlists/default                         (Bearer JWT, any user type)

# Public
GET    /api/v1/vehicles          (search/list, no auth)
GET    /api/v1/vehicles/:id      (public detail, no auth)
GET    /api/v1/features          (feature list, no auth)
```

### Senna-Catalog (GraphQL) — `http://localhost:8081/query`

```graphql
query availableYears(country: String, source: String): [Int!]!
query availableMakes(year: Int, country: String, source: String): [String!]!
query availableModels(year: Int!, make: String!, country: String, source: String): [String!]!
query availableTrims(year: Int!, make: String!, model: String!, country: String, source: String): [String!]!
query vehicleConfiguration(id: ID!): VehicleConfiguration
query listVehicleConfigurations(input: ListVehicleConfigurationsInput): VehicleConfigurationPage!
```

### JWT Payload shape (from `user_auth_handler.go`)
```json
{ "user_id": "uuid", "user_type": "individual|dealership|admin", "dealership_id": "uuid|null", "exp": 1234567890 }
```

---

## Proposed Additional Web-Native Features

Beyond direct parity with the mobile app, the web platform enables:

1. **Shot Checklist Panel** — After uploading images, compare the uploaded `image_type` slugs against the default shotlist items. Show a visual checkerboard: green for captured angles, red/outlined for missing. The user cannot take new photos but can see what the mobile app still needs to capture.
2. **Image Reordering & Primary Toggle** — On web, drag-and-drop (or arrow buttons) to adjust `display_order`; click to mark an image as primary/hero.
3. **Catalog Autocomplete (Cascading Selects)** — When creating a vehicle, drive Year → Make → Model → Trim from Catalog API. On trim selection, preview the full VehicleConfiguration specs panel (engine, body, performance) so the seller sees exactly what they own.
4. **Vehicle Sharing** — One-click "Copy Share Link" that constructs the public `/vehicles/:id` URL and copies it to the clipboard.
5. **Vehicle Status Badge** — Visible color-coded status on each card (Draft, Active, Sold, Inactive) with an inline change action.
6. **Specs Tab in Vehicle Detail** — Dedicated tab showing CatalogFeatures and CatalogConfig data as a formatted spec sheet.

---

## Task 0: Local Dev Setup (MANDATORY — complete before Task 1)

**Spec:** Get Senna-API and Senna-Catalog running locally so you can test API calls during development.

### Step 1: Start Senna-API
```bash
cd /Users/E67244/Documents/Senna/Senna-API
docker compose up -d          # starts postgres:5433, opensearch:9200, minio:9000
make migrate                  # or: go run ./cmd/migrate
cp environments/.env.local .env
go run main.go
# Expected: listening on :8080
```

### Step 2: Start Senna-Catalog on port 8081
```bash
cd /Users/E67244/Documents/Senna/Senna-Catalog
cp environments/.env.local .env
# Edit .env: set PORT=8081
PORT=8081 go run main.go
# Expected: GraphQL playground at http://localhost:8081/playground
```

### Step 3: Smoke test APIs
```bash
# Senna-API health
curl http://localhost:8080/health
# Expected: {"status":"ok"}

# Register a test user
curl -s -X POST http://localhost:8080/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@senna.local","username":"testuser","password":"Test1234!"}' | jq .
# Expected: {"token":"eyJ..."}

# Catalog GraphQL
curl -s -X POST http://localhost:8081/query \
  -H "Content-Type: application/json" \
  -d '{"query":"{ availableYears }"}' | jq .
# Expected: {"data":{"availableYears":[...]}}
```

**GATE: Do not start Task 1 until both APIs respond correctly.**

---

## Task 1: Bootstrap Vite + React Project

**Spec:**
- Purpose: Initialize the Senna-UI project with all dependencies and configuration
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `src/main.tsx`, `index.html`
- Configure Tailwind CSS v4, path aliases (`@/` → `src/`), env variable types

**Files:**
- Create: `package.json`
- Create: `vite.config.ts`
- Create: `tsconfig.json`
- Create: `postcss.config.js`
- Create: `src/main.tsx`
- Create: `src/index.css`
- Create: `src/vite-env.d.ts`
- Create: `index.html`
- Create: `.env.local`
- Create: `.env.example`

### Step 1: Initialize package.json
```bash
cd /Users/E67244/Documents/Senna/Senna-UI
npm create vite@latest . -- --template react-ts
# When prompted: "Current directory is not empty" → select "Ignore files and continue"
# Then overwrite package.json manually with the content below
```

```json
{
  "name": "senna-ui",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "lint": "eslint . --ext ts,tsx --report-unused-disable-directives --max-warnings 0",
    "type-check": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "@apollo/client": "^3.14.1",
    "@hookform/resolvers": "^5.4.0",
    "@radix-ui/react-dialog": "^1.1.16",
    "@radix-ui/react-dropdown-menu": "^2.1.17",
    "@radix-ui/react-label": "^2.1.9",
    "@radix-ui/react-select": "^2.3.0",
    "@radix-ui/react-tabs": "^1.1.14",
    "@radix-ui/react-toast": "^1.2.16",
    "@radix-ui/react-tooltip": "^1.2.9",
    "@tanstack/react-query": "^5.101.0",
    "@tanstack/react-query-devtools": "^5.101.0",
    "class-variance-authority": "^0.7.1",
    "clsx": "^2.1.1",
    "graphql": "^16.14.2",
    "lucide-react": "^0.469.0",
    "react": "^19.2.0",
    "react-dom": "^19.2.0",
    "react-hook-form": "^7.78.0",
    "react-router": "^7.17.0",
    "tailwind-merge": "^3.6.0",
    "zod": "^4.4.3",
    "zustand": "^5.0.14"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4.3.0",
    "@testing-library/jest-dom": "^6.9.1",
    "@testing-library/react": "^16.3.2",
    "@testing-library/user-event": "^14.6.1",
    "@types/node": "^24.0.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^4.3.1",
    "autoprefixer": "^10.5.0",
    "jsdom": "^26.0.0",
    "postcss": "^8.5.0",
    "tailwindcss": "^4.3.3",
    "typescript": "^5.5.0",
    "vite": "^6.0.0",
    "vitest": "^3.0.0"
  }
}
```

### Step 2: Install dependencies
```bash
npm install
```

### Step 3: Configure vite.config.ts
```typescript
// vite.config.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
})
```

### Step 4: Configure tsconfig.json
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "noEmit": true,
    "strict": true,
    "skipLibCheck": true,
    "jsx": "react-jsx",
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src"]
}
```

### Step 5: Configure postcss.config.js
```javascript
export default {
  plugins: {
    '@tailwindcss/postcss': {},
    autoprefixer: {},
  },
}
```

### Step 6: Create src/index.css
```css
@import "tailwindcss";
```

### Step 7: Create .env.local
```
VITE_API_URL=http://localhost:8080/api/v1
VITE_CATALOG_URL=http://localhost:8081/query
```

### Step 8: Create .env.example
```
VITE_API_URL=http://localhost:8080/api/v1
VITE_CATALOG_URL=http://localhost:8081/query
```

### Step 9: Create src/vite-env.d.ts
```typescript
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string
  readonly VITE_CATALOG_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
```

### Step 10: Create src/test/setup.ts
```typescript
import '@testing-library/jest-dom'
```

### Step 11: Verify it starts
```bash
npm run dev
# Expected: Local: http://localhost:5173/
```

### Step 12: Commit
```bash
git add -A
git commit -m "feat: bootstrap Vite + React + TypeScript project with Tailwind CSS v4"
```

---

## Task 2: Type Definitions + API Client

**Spec:**
- Purpose: Centralized TypeScript types that mirror Senna-API JSON responses, plus a typed fetch wrapper and an Apollo Client instance for Catalog
- Inputs: `VITE_API_URL`, JWT token from localStorage
- Outputs: `apiClient<T>()` function, `apolloClient` instance, all shared types

**Files:**
- Create: `src/types/auth.ts`
- Create: `src/types/vehicle.ts`
- Create: `src/types/shotlist.ts`
- Create: `src/api/client.ts`
- Create: `src/api/auth.ts`
- Create: `src/api/vehicles.ts`
- Create: `src/api/images.ts`
- Create: `src/api/shotlist.ts`
- Create: `src/catalog/apolloClient.ts`
- Create: `src/catalog/queries.ts`

### Step 1: Create src/types/auth.ts
```typescript
export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  email: string
  username: string
  password: string
  first_name?: string
  last_name?: string
}

export interface AuthResponse {
  token: string
}

export interface JwtPayload {
  user_id: string
  user_type: 'individual' | 'dealership' | 'admin'
  dealership_id?: string
  exp: number
}

export interface UserProfile {
  id: string
  email: string
  username: string
  first_name?: string
  last_name?: string
  phone?: string
  avatar_url?: string
}
```

### Step 2: Create src/types/vehicle.ts
```typescript
export interface VehicleImage {
  id: string
  cdn_url: string
  image_type: string
  display_order: number
  is_primary: boolean
  alt_text?: string
  original_filename: string
}

export interface Vehicle {
  id: string
  user_id: string | null
  dealership_id: string | null
  listing_type_id: number
  listing_type: string
  status_id: number
  status: string
  make?: string | null
  model?: string | null
  trim?: string | null
  year?: number | null
  vin?: string | null
  plate?: string | null
  price?: string | null       // numeric comes as string from Go pgtype.Numeric
  odometer?: number | null
  exterior_color?: string | null
  interior_color?: string | null
  vehicle_configuration_id?: string | null
  config_snapshot?: Record<string, unknown> | null
  features?: string[]
  hero_image?: { id: string; cdn_url: string } | null
  images?: VehicleImage[]
  created_at: string
  updated_at: string
}

export interface CreateVehicleRequest {
  make: string
  model: string
  trim: string
  year: number
  vin?: string
  plate?: string
  price?: number
  odometer?: number
  exterior_color?: string
  interior_color?: string
  vehicle_configuration_id?: string
  catalog_config?: Record<string, unknown>
  status_id?: number
}

export interface UpdateVehicleRequest {
  price?: number
  status_id?: number
  exterior_color?: string
  interior_color?: string
  odometer?: number
  catalog_config?: Record<string, unknown>
}
```

### Step 3: Create src/types/shotlist.ts
```typescript
export interface ShotlistItem {
  id: string
  shotlist_id: string
  slug: string
  name: string
  description?: string
  avatar_cdn_url?: string
  display_order: number
  is_required: boolean
}

export interface Shotlist {
  id: string
  name: string
  slug: string
  items: ShotlistItem[]
}
```

### Step 4: Create src/api/client.ts
```typescript
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1'

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

interface RequestOptions {
  method?: string
  body?: unknown
  headers?: Record<string, string>
  auth?: boolean
}

function getToken(): string | null {
  return localStorage.getItem('senna_token')
}

export async function apiClient<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, headers = {}, auth = false } = options

  if (auth) {
    const token = getToken()
    if (token) headers['Authorization'] = `Bearer ${token}`
  }

  const isFormData = body instanceof FormData
  if (body && !isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: isFormData ? body : body != null ? JSON.stringify(body) : undefined,
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new ApiError(res.status, (err as { error?: string }).error ?? 'Unknown error')
  }

  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}
```

### Step 5: Create src/api/auth.ts
```typescript
import { apiClient } from './client'
import type { AuthResponse, LoginRequest, RegisterRequest, UserProfile } from '@/types/auth'

export const loginUser = (data: LoginRequest) =>
  apiClient<AuthResponse>('/auth/login', { method: 'POST', body: data })

export const registerUser = (data: RegisterRequest) =>
  apiClient<AuthResponse>('/auth/register', { method: 'POST', body: data })

export const fetchProfile = () =>
  apiClient<UserProfile>('/my/profile', { auth: true })
```

### Step 6: Create src/api/vehicles.ts
```typescript
import { apiClient } from './client'
import type { Vehicle, CreateVehicleRequest, UpdateVehicleRequest } from '@/types/vehicle'

export const fetchMyVehicles = () =>
  apiClient<Vehicle[]>('/my/vehicles', { auth: true })

export const fetchMyVehicle = (id: string) =>
  apiClient<Vehicle>(`/my/vehicles/${id}`, { auth: true })

export const createVehicle = (data: CreateVehicleRequest) =>
  apiClient<Vehicle>('/my/vehicles', { method: 'POST', body: data, auth: true })

export const updateVehicle = (id: string, data: UpdateVehicleRequest) =>
  apiClient<Vehicle>(`/my/vehicles/${id}`, { method: 'PUT', body: data, auth: true })

export const deleteVehicle = (id: string) =>
  apiClient<void>(`/my/vehicles/${id}`, { method: 'DELETE', auth: true })
```

### Step 7: Create src/api/images.ts
```typescript
import { apiClient } from './client'
import type { VehicleImage } from '@/types/vehicle'

export const fetchVehicleImages = (vehicleId: string) =>
  apiClient<VehicleImage[]>(`/vehicles/${vehicleId}/images`)

export const uploadVehicleImage = (vehicleId: string, formData: FormData) =>
  apiClient<VehicleImage>(`/my/vehicles/${vehicleId}/images`, {
    method: 'POST',
    body: formData,
    auth: true,
  })

export const deleteVehicleImage = (vehicleId: string, imageId: string) =>
  apiClient<void>(`/my/vehicles/${vehicleId}/images/${imageId}`, {
    method: 'DELETE',
    auth: true,
  })
```

### Step 8: Create src/api/shotlist.ts
```typescript
import { apiClient } from './client'
import type { Shotlist } from '@/types/shotlist'

export const fetchDefaultShotlist = () =>
  apiClient<Shotlist>('/shotlists/default', { auth: true })
```

### Step 9: Create src/catalog/apolloClient.ts
```typescript
import { ApolloClient, InMemoryCache, createHttpLink } from '@apollo/client'

const httpLink = createHttpLink({
  uri: import.meta.env.VITE_CATALOG_URL || 'http://localhost:8081/query',
})

export const catalogClient = new ApolloClient({
  link: httpLink,
  cache: new InMemoryCache(),
})
```

### Step 10: Create src/catalog/queries.ts
```typescript
import { gql } from '@apollo/client'

export const AVAILABLE_YEARS = gql`
  query AvailableYears {
    availableYears
  }
`

export const AVAILABLE_MAKES = gql`
  query AvailableMakes($year: Int) {
    availableMakes(year: $year)
  }
`

export const AVAILABLE_MODELS = gql`
  query AvailableModels($year: Int!, $make: String!) {
    availableModels(year: $year, make: $make)
  }
`

export const AVAILABLE_TRIMS = gql`
  query AvailableTrims($year: Int!, $make: String!, $model: String!) {
    availableTrims(year: $year, make: $make, model: $model)
  }
`

export const VEHICLE_CONFIGURATION = gql`
  query VehicleConfiguration($id: ID!) {
    vehicleConfiguration(id: $id) {
      id
      make
      model
      trim
      year
      description
      features {
        id
        name
        label
        category
      }
      powertrain {
        engineFuelType
        engineHp
        transmissionType
        drivetrain
        engineIsElectric
      }
      body {
        bodyStyle
        doorCount
        seatCount
        segment
      }
      performance {
        topSpeedKmh
        acceleration0100Sec
        consumptionMixedL100km
        rangeKm
      }
    }
  }
`

export const LIST_VEHICLE_CONFIGURATIONS = gql`
  query ListVehicleConfigurations($input: ListVehicleConfigurationsInput) {
    listVehicleConfigurations(input: $input) {
      items {
        id
        make
        model
        trim
        year
      }
      totalCount
    }
  }
`
```

### Step 11: Write tests for apiClient
```typescript
// src/api/__tests__/client.test.ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { apiClient, ApiError } from '../client'

describe('apiClient', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
    localStorage.clear()
  })
  afterEach(() => vi.unstubAllGlobals())

  it('sends GET by default', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true }), { status: 200 })
    )
    const result = await apiClient('/health')
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/health'),
      expect.objectContaining({ method: 'GET' })
    )
    expect(result).toEqual({ ok: true })
  })

  it('attaches Authorization header when auth=true and token exists', async () => {
    localStorage.setItem('senna_token', 'test-jwt')
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(JSON.stringify({}), { status: 200 })
    )
    await apiClient('/my/profile', { auth: true })
    const [, opts] = vi.mocked(fetch).mock.calls[0]
    expect((opts as RequestInit).headers).toMatchObject({ Authorization: 'Bearer test-jwt' })
  })

  it('throws ApiError on non-2xx response', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'invalid credentials' }), { status: 401 })
    )
    await expect(apiClient('/auth/login')).rejects.toThrow(ApiError)
  })

  it('returns undefined on 204', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(null, { status: 204 })
    )
    const result = await apiClient('/my/vehicles/123', { method: 'DELETE', auth: true })
    expect(result).toBeUndefined()
  })
})
```

### Step 12: Run tests
```bash
npm test
# Expected: 4 passed
```

### Step 13: Commit
```bash
git add -A
git commit -m "feat: add type definitions, REST API client, and Apollo Catalog client"
```

---

## Task 3: Auth Store + Login + Register Pages

**Spec:**
- Purpose: JWT-based authentication state with persistence; login and register flows
- Inputs: `email + password` → POST `/auth/login` → JWT token
- Outputs: `useAuthStore()` with `login()`, `logout()`, `isAuthenticated`, `userType`, `userId`; two route pages
- Error cases: expired token is auto-cleared; wrong credentials show inline error

**Files:**
- Create: `src/stores/authStore.ts`
- Create: `src/lib/jwt.ts`
- Create: `src/pages/Auth/LoginPage.tsx`
- Create: `src/pages/Auth/RegisterPage.tsx`
- Create: `src/components/auth/ProtectedRoute.tsx`

### Step 1: Write failing test for JWT decode
```typescript
// src/lib/__tests__/jwt.test.ts
import { describe, it, expect } from 'vitest'
import { decodeJwt, isTokenExpired } from '../jwt'

describe('decodeJwt', () => {
  const makeToken = (payload: object) => {
    const encoded = btoa(JSON.stringify(payload))
    return `header.${encoded}.signature`
  }

  it('decodes a valid JWT payload', () => {
    const payload = { user_id: 'abc', user_type: 'individual', exp: 9999999999 }
    expect(decodeJwt(makeToken(payload))).toMatchObject(payload)
  })

  it('returns null for malformed token', () => {
    expect(decodeJwt('not-a-jwt')).toBeNull()
  })
})

describe('isTokenExpired', () => {
  it('returns true for past expiry', () => {
    expect(isTokenExpired({ exp: 1 } as never)).toBe(true)
  })

  it('returns false for future expiry', () => {
    expect(isTokenExpired({ exp: 9999999999 } as never)).toBe(false)
  })
})
```

### Step 2: Verify test fails
```bash
npm test
# Expected: FAIL — jwt.ts not found
```

### Step 3: Create src/lib/jwt.ts
```typescript
import type { JwtPayload } from '@/types/auth'

export function decodeJwt(token: string): JwtPayload | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const payload = parts[1]
    const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    return JSON.parse(decoded) as JwtPayload
  } catch {
    return null
  }
}

export function isTokenExpired(payload: JwtPayload): boolean {
  return Date.now() >= payload.exp * 1000
}
```

### Step 4: Verify test passes
```bash
npm test
# Expected: PASS
```

### Step 5: Create src/stores/authStore.ts
```typescript
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { decodeJwt, isTokenExpired } from '@/lib/jwt'
import type { JwtPayload, UserProfile } from '@/types/auth'

interface AuthState {
  token: string | null
  userType: JwtPayload['user_type'] | null
  userId: string | null
  profile: UserProfile | null
  isAuthenticated: boolean

  login: (token: string) => void
  logout: () => void
  setProfile: (profile: UserProfile) => void
  checkAuth: () => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      userType: null,
      userId: null,
      profile: null,
      isAuthenticated: false,

      login(token) {
        const payload = decodeJwt(token)
        if (!payload || isTokenExpired(payload)) return
        localStorage.setItem('senna_token', token)
        set({
          token,
          userType: payload.user_type,
          userId: payload.user_id,
          isAuthenticated: true,
        })
      },

      logout() {
        localStorage.removeItem('senna_token')
        set({ token: null, userType: null, userId: null, profile: null, isAuthenticated: false })
      },

      setProfile(profile) {
        set({ profile })
      },

      checkAuth() {
        const { token } = get()
        if (!token) return false
        const payload = decodeJwt(token)
        if (!payload || isTokenExpired(payload)) {
          get().logout()
          return false
        }
        return true
      },
    }),
    { name: 'senna-auth' },
  ),
)
```

### Step 6: Create src/components/auth/ProtectedRoute.tsx
```typescript
import { Navigate } from 'react-router'
import { useAuthStore } from '@/stores/authStore'

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const checkAuth = useAuthStore((s) => s.checkAuth)

  if (!isAuthenticated || !checkAuth()) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}
```

### Step 7: Create src/pages/Auth/LoginPage.tsx
```typescript
import { useState } from 'react'
import { useNavigate, Link } from 'react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { loginUser } from '@/api/auth'
import { useAuthStore } from '@/stores/authStore'
import { ApiError } from '@/api/client'

const schema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
})
type FormValues = z.infer<typeof schema>

export function LoginPage() {
  const navigate = useNavigate()
  const login = useAuthStore((s) => s.login)
  const [serverError, setServerError] = useState('')

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (values: FormValues) => {
    setServerError('')
    try {
      const { token } = await loginUser(values)
      login(token)
      navigate('/dashboard')
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setServerError('Invalid email or password')
      } else {
        setServerError('Something went wrong. Please try again.')
      }
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Sign in to Senna</h1>

        {serverError && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-4">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              {...register('email')}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="you@example.com"
            />
            {errors.email && <p className="text-red-600 text-xs mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input
              type="password"
              {...register('password')}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="••••••••"
            />
            {errors.password && <p className="text-red-600 text-xs mt-1">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-indigo-600 text-white rounded-lg py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="text-sm text-gray-500 text-center mt-4">
          Don't have an account?{' '}
          <Link to="/register" className="text-indigo-600 hover:underline">Register</Link>
        </p>
      </div>
    </div>
  )
}
```

### Step 8: Create src/pages/Auth/RegisterPage.tsx
```typescript
import { useState } from 'react'
import { useNavigate, Link } from 'react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { registerUser } from '@/api/auth'
import { useAuthStore } from '@/stores/authStore'
import { ApiError } from '@/api/client'

const schema = z.object({
  email: z.string().email('Invalid email'),
  username: z.string().min(3, 'Username must be at least 3 characters'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  first_name: z.string().optional(),
  last_name: z.string().optional(),
})
type FormValues = z.infer<typeof schema>

export function RegisterPage() {
  const navigate = useNavigate()
  const login = useAuthStore((s) => s.login)
  const [serverError, setServerError] = useState('')

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (values: FormValues) => {
    setServerError('')
    try {
      const { token } = await registerUser(values)
      login(token)
      navigate('/dashboard')
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setServerError('Email already registered. Try logging in.')
      } else {
        setServerError('Something went wrong. Please try again.')
      }
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Create account</h1>

        {serverError && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-4">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {(['email', 'username', 'password', 'first_name', 'last_name'] as const).map((field) => (
            <div key={field}>
              <label className="block text-sm font-medium text-gray-700 mb-1 capitalize">
                {field.replace('_', ' ')}
              </label>
              <input
                type={field === 'password' ? 'password' : field === 'email' ? 'email' : 'text'}
                {...register(field)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              {errors[field] && (
                <p className="text-red-600 text-xs mt-1">{errors[field]?.message}</p>
              )}
            </div>
          ))}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-indigo-600 text-white rounded-lg py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            {isSubmitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="text-sm text-gray-500 text-center mt-4">
          Already have an account?{' '}
          <Link to="/login" className="text-indigo-600 hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
```

### Step 9: Run type-check
```bash
npm run type-check
# Expected: no errors
```

### Step 10: Commit
```bash
git add -A
git commit -m "feat: add auth store (Zustand + JWT), login page, register page, protected route"
```

---

## Task 4: App Shell, Router, and Main Entry

**Spec:**
- Purpose: Wire up all providers (QueryClient, ApolloProvider) and define the route tree; create the sidebar dashboard shell
- Inputs: React Router routes, auth state
- Outputs: running app with `/login`, `/register`, and `/dashboard` routes; sidebar navigation

**Files:**
- Create: `src/router.tsx`
- Create: `src/App.tsx`
- Create: `src/main.tsx`
- Create: `src/components/layout/Sidebar.tsx`
- Create: `src/components/layout/DashboardLayout.tsx`
- Create: `src/lib/cn.ts`

### Step 1: Create src/lib/cn.ts
```typescript
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
```

### Step 2: Create src/components/layout/Sidebar.tsx
```typescript
import { NavLink } from 'react-router'
import { Car, LogOut, User } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { cn } from '@/lib/cn'

const NAV_ITEMS = [
  { to: '/dashboard/vehicles', icon: Car, label: 'My Vehicles' },
  { to: '/dashboard/profile', icon: User, label: 'Profile' },
]

export function Sidebar() {
  const logout = useAuthStore((s) => s.logout)
  const profile = useAuthStore((s) => s.profile)

  return (
    <aside className="w-60 min-h-screen bg-gray-900 text-white flex flex-col">
      <div className="px-5 py-6 border-b border-gray-700">
        <span className="text-lg font-bold tracking-tight">Senna</span>
        {profile && (
          <p className="text-xs text-gray-400 mt-1 truncate">{profile.email}</p>
        )}
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                isActive
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white',
              )
            }
          >
            <Icon className="w-4 h-4" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="px-3 py-4 border-t border-gray-700">
        <button
          onClick={logout}
          className="flex items-center gap-3 px-3 py-2 w-full text-sm text-gray-300 hover:bg-gray-800 hover:text-white rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </aside>
  )
}
```

### Step 3: Create src/components/layout/DashboardLayout.tsx
```typescript
import { Outlet } from 'react-router'
import { Sidebar } from './Sidebar'

export function DashboardLayout() {
  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
```

### Step 4: Create src/router.tsx
```typescript
import { createBrowserRouter, Navigate } from 'react-router'
import { LoginPage } from '@/pages/Auth/LoginPage'
import { RegisterPage } from '@/pages/Auth/RegisterPage'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'

// Lazy-loaded pages (Tasks 5–10)
import { lazy, Suspense } from 'react'
const VehicleListPage = lazy(() => import('@/pages/Dashboard/VehicleListPage').then(m => ({ default: m.VehicleListPage })))
const VehicleDetailPage = lazy(() => import('@/pages/Dashboard/VehicleDetailPage').then(m => ({ default: m.VehicleDetailPage })))
const VehicleCreatePage = lazy(() => import('@/pages/Dashboard/VehicleCreatePage').then(m => ({ default: m.VehicleCreatePage })))
const VehicleEditPage = lazy(() => import('@/pages/Dashboard/VehicleEditPage').then(m => ({ default: m.VehicleEditPage })))
const ProfilePage = lazy(() => import('@/pages/Dashboard/ProfilePage').then(m => ({ default: m.ProfilePage })))

function Loading() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
    </div>
  )
}

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  {
    path: '/dashboard',
    element: (
      <ProtectedRoute>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/dashboard/vehicles" replace /> },
      {
        path: 'vehicles',
        element: <Suspense fallback={<Loading />}><VehicleListPage /></Suspense>,
      },
      {
        path: 'vehicles/new',
        element: <Suspense fallback={<Loading />}><VehicleCreatePage /></Suspense>,
      },
      {
        path: 'vehicles/:id',
        element: <Suspense fallback={<Loading />}><VehicleDetailPage /></Suspense>,
      },
      {
        path: 'vehicles/:id/edit',
        element: <Suspense fallback={<Loading />}><VehicleEditPage /></Suspense>,
      },
      {
        path: 'profile',
        element: <Suspense fallback={<Loading />}><ProfilePage /></Suspense>,
      },
    ],
  },
  { path: '*', element: <Navigate to="/login" replace /> },
])
```

### Step 5: Create src/main.tsx
```typescript
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { ApolloProvider } from '@apollo/client'
import { catalogClient } from '@/catalog/apolloClient'
import { router } from './router'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 1000 * 60 * 5, retry: 1 },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ApolloProvider client={catalogClient}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
        <ReactQueryDevtools initialIsOpen={false} />
      </QueryClientProvider>
    </ApolloProvider>
  </StrictMode>,
)
```

### Step 6: Create src/App.tsx (placeholder)
```typescript
// App.tsx — entry delegated to router.tsx
export default function App() {
  return null
}
```

### Step 7: Create stub placeholder pages (so router doesn't crash)
Create these minimal stubs so imports resolve:
- `src/pages/Dashboard/VehicleListPage.tsx` → `export function VehicleListPage() { return <div>Vehicles</div> }`
- `src/pages/Dashboard/VehicleDetailPage.tsx` → `export function VehicleDetailPage() { return <div>Detail</div> }`
- `src/pages/Dashboard/VehicleCreatePage.tsx` → `export function VehicleCreatePage() { return <div>Create</div> }`
- `src/pages/Dashboard/VehicleEditPage.tsx` → `export function VehicleEditPage() { return <div>Edit</div> }`
- `src/pages/Dashboard/ProfilePage.tsx` → `export function ProfilePage() { return <div>Profile</div> }`

### Step 8: Verify app starts and login route is reachable
```bash
npm run dev
# Navigate to http://localhost:5173 → redirects to /login
# Expected: login form is displayed
```

### Step 9: Type-check
```bash
npm run type-check
# Expected: no errors
```

### Step 10: Commit
```bash
git add -A
git commit -m "feat: add app shell, sidebar layout, router with lazy-loaded routes"
```

---

## Task 5: Vehicle List Page

**Spec:**
- Purpose: Display all of the authenticated user's vehicles in a grid with status badges and navigation to detail/edit
- Inputs: `GET /my/vehicles` (auth required)
- Outputs: `VehicleListPage`, `VehicleCard` component, loading/empty/error states
- Invariants: only shows vehicles belonging to the logged-in user

**Files:**
- Modify: `src/pages/Dashboard/VehicleListPage.tsx`
- Create: `src/components/vehicle/VehicleCard.tsx`
- Create: `src/hooks/useMyVehicles.ts`

### Step 1: Create src/hooks/useMyVehicles.ts
```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { fetchMyVehicles, deleteVehicle } from '@/api/vehicles'

export const VEHICLES_KEY = ['my-vehicles'] as const

export function useMyVehicles() {
  return useQuery({
    queryKey: VEHICLES_KEY,
    queryFn: fetchMyVehicles,
  })
}

export function useDeleteVehicle() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: deleteVehicle,
    onSuccess: () => qc.invalidateQueries({ queryKey: VEHICLES_KEY }),
  })
}
```

### Step 2: Create src/components/vehicle/VehicleCard.tsx
```typescript
import { Link } from 'react-router'
import { Pencil, Trash2, ExternalLink } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { Vehicle } from '@/types/vehicle'

const STATUS_STYLES: Record<string, string> = {
  active:   'bg-green-100 text-green-700',
  draft:    'bg-gray-100 text-gray-600',
  sold:     'bg-blue-100 text-blue-700',
  inactive: 'bg-red-100 text-red-600',
}

interface Props {
  vehicle: Vehicle
  onDelete: (id: string) => void
}

function formatPrice(price?: string | null) {
  if (!price) return null
  const n = parseFloat(price)
  if (isNaN(n)) return null
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
}

export function VehicleCard({ vehicle, onDelete }: Props) {
  const title = [vehicle.year, vehicle.make, vehicle.model, vehicle.trim].filter(Boolean).join(' ') || 'Unnamed Vehicle'
  const status = vehicle.status?.toLowerCase() ?? 'draft'
  const price = formatPrice(vehicle.price)

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow">
      <div className="aspect-video bg-gray-100 relative">
        {vehicle.hero_image ? (
          <img
            src={vehicle.hero_image.cdn_url}
            alt={title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
            No image
          </div>
        )}
        <span className={cn(
          'absolute top-2 right-2 text-xs font-medium px-2 py-0.5 rounded-full capitalize',
          STATUS_STYLES[status] ?? STATUS_STYLES.draft,
        )}>
          {status}
        </span>
      </div>

      <div className="p-4">
        <h3 className="font-semibold text-gray-900 text-sm truncate">{title}</h3>
        {price && <p className="text-indigo-600 font-bold text-sm mt-0.5">{price}</p>}
        {vehicle.odometer != null && (
          <p className="text-gray-500 text-xs mt-0.5">{vehicle.odometer.toLocaleString()} km</p>
        )}

        <div className="flex items-center gap-2 mt-3">
          <Link
            to={`/dashboard/vehicles/${vehicle.id}`}
            className="flex-1 text-center text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 py-1.5 rounded-lg transition-colors"
          >
            <ExternalLink className="w-3 h-3 inline mr-1" />
            View
          </Link>
          <Link
            to={`/dashboard/vehicles/${vehicle.id}/edit`}
            className="flex-1 text-center text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-700 py-1.5 rounded-lg transition-colors"
          >
            <Pencil className="w-3 h-3 inline mr-1" />
            Edit
          </Link>
          <button
            onClick={() => {
              if (window.confirm(`Delete "${title}"?`)) onDelete(vehicle.id)
            }}
            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
```

### Step 3: Implement VehicleListPage
```typescript
// src/pages/Dashboard/VehicleListPage.tsx
import { Link } from 'react-router'
import { PlusCircle } from 'lucide-react'
import { VehicleCard } from '@/components/vehicle/VehicleCard'
import { useMyVehicles, useDeleteVehicle } from '@/hooks/useMyVehicles'

export function VehicleListPage() {
  const { data: vehicles, isLoading, error } = useMyVehicles()
  const { mutate: deleteVehicle } = useDeleteVehicle()

  return (
    <div className="p-6 max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-900">My Vehicles</h1>
        <Link
          to="/dashboard/vehicles/new"
          className="flex items-center gap-2 bg-indigo-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <PlusCircle className="w-4 h-4" />
          Add Vehicle
        </Link>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 text-sm rounded-lg px-4 py-3 mb-4">
          Failed to load vehicles. Please refresh.
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-100 h-56 animate-pulse" />
          ))}
        </div>
      ) : vehicles?.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-lg mb-2">No vehicles yet</p>
          <p className="text-sm">Add your first vehicle to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {vehicles?.map((v) => (
            <VehicleCard key={v.id} vehicle={v} onDelete={deleteVehicle} />
          ))}
        </div>
      )}
    </div>
  )
}
```

### Step 4: Type-check
```bash
npm run type-check
# Expected: no errors
```

### Step 5: Commit
```bash
git add -A
git commit -m "feat: vehicle list page with cards, status badges, delete action"
```

---

## Task 6: Vehicle Detail Page

**Spec:**
- Purpose: Show full vehicle detail — image gallery, vehicle specs, Catalog features, video section (view only), and shot checklist
- Inputs: `GET /my/vehicles/:id` + `GET /vehicles/:id/images` + `GET /shotlists/default`
- Outputs: Tabbed detail page with Gallery, Specs, and Shot Checklist tabs
- Note: Web cannot record or upload video — the video tab shows any existing video URLs from `media_urls` read-only

**Files:**
- Modify: `src/pages/Dashboard/VehicleDetailPage.tsx`
- Create: `src/components/vehicle/ImageGallery.tsx`
- Create: `src/components/vehicle/SpecsPanel.tsx`
- Create: `src/components/vehicle/ShotChecklist.tsx`
- Create: `src/hooks/useVehicleDetail.ts`

### Step 1: Create src/hooks/useVehicleDetail.ts
```typescript
import { useQuery } from '@tanstack/react-query'
import { fetchMyVehicle } from '@/api/vehicles'
import { fetchVehicleImages } from '@/api/images'
import { fetchDefaultShotlist } from '@/api/shotlist'

export const vehicleDetailKey = (id: string) => ['vehicle', id] as const
export const vehicleImagesKey = (id: string) => ['vehicle-images', id] as const
export const shotlistKey = ['shotlist-default'] as const

export function useVehicleDetail(id: string) {
  return useQuery({
    queryKey: vehicleDetailKey(id),
    queryFn: () => fetchMyVehicle(id),
  })
}

export function useVehicleImages(id: string) {
  return useQuery({
    queryKey: vehicleImagesKey(id),
    queryFn: () => fetchVehicleImages(id),
  })
}

export function useDefaultShotlist() {
  return useQuery({
    queryKey: shotlistKey,
    queryFn: fetchDefaultShotlist,
    staleTime: Infinity, // shotlist changes rarely
  })
}
```

### Step 2: Create src/components/vehicle/ImageGallery.tsx
```typescript
import { useState } from 'react'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { VehicleImage } from '@/types/vehicle'

interface Props {
  images: VehicleImage[]
  vehicleId: string
  onDeleteImage?: (imageId: string) => void
  canEdit?: boolean
}

export function ImageGallery({ images, onDeleteImage, canEdit }: Props) {
  const [lightbox, setLightbox] = useState<number | null>(null)
  const sorted = [...images].sort((a, b) => a.display_order - b.display_order)

  const prev = () => setLightbox((n) => (n != null ? Math.max(0, n - 1) : null))
  const next = () => setLightbox((n) => (n != null ? Math.min(sorted.length - 1, n + 1) : null))

  if (images.length === 0) {
    return (
      <div className="border-2 border-dashed border-gray-200 rounded-xl h-48 flex items-center justify-center text-gray-400 text-sm">
        No images uploaded yet
      </div>
    )
  }

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {sorted.map((img, idx) => (
          <div key={img.id} className="relative group aspect-video bg-gray-100 rounded-lg overflow-hidden">
            <img
              src={img.cdn_url}
              alt={img.alt_text || img.image_type}
              className="w-full h-full object-cover cursor-pointer hover:opacity-90 transition-opacity"
              onClick={() => setLightbox(idx)}
            />
            {img.is_primary && (
              <span className="absolute top-1 left-1 bg-indigo-600 text-white text-xs px-1.5 py-0.5 rounded">
                Primary
              </span>
            )}
            {canEdit && onDeleteImage && (
              <button
                onClick={(e) => { e.stopPropagation(); onDeleteImage(img.id) }}
                className="absolute top-1 right-1 bg-black/50 text-white rounded p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="w-3 h-3" />
              </button>
            )}
            <span className="absolute bottom-1 left-1 bg-black/50 text-white text-xs px-1 rounded capitalize">
              {img.image_type.replace(/-/g, ' ')}
            </span>
          </div>
        ))}
      </div>

      {/* Lightbox */}
      {lightbox != null && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center"
          onClick={() => setLightbox(null)}
        >
          <button
            className="absolute left-4 text-white p-2 hover:bg-white/10 rounded-full"
            onClick={(e) => { e.stopPropagation(); prev() }}
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <img
            src={sorted[lightbox].cdn_url}
            alt={sorted[lightbox].image_type}
            className="max-h-[85vh] max-w-[90vw] object-contain"
            onClick={(e) => e.stopPropagation()}
          />

          <button
            className="absolute right-4 text-white p-2 hover:bg-white/10 rounded-full"
            onClick={(e) => { e.stopPropagation(); next() }}
          >
            <ChevronRight className="w-6 h-6" />
          </button>

          <button
            className="absolute top-4 right-4 text-white p-2 hover:bg-white/10 rounded-full"
            onClick={() => setLightbox(null)}
          >
            <X className="w-6 h-6" />
          </button>

          <div className="absolute bottom-4 text-white text-sm">
            {lightbox + 1} / {sorted.length}
          </div>
        </div>
      )}
    </>
  )
}
```

### Step 3: Create src/components/vehicle/ShotChecklist.tsx
```typescript
import { CheckCircle2, Circle } from 'lucide-react'
import type { ShotlistItem } from '@/types/shotlist'
import type { VehicleImage } from '@/types/vehicle'
import { cn } from '@/lib/cn'

interface Props {
  shotlistItems: ShotlistItem[]
  vehicleImages: VehicleImage[]
}

export function ShotChecklist({ shotlistItems, vehicleImages }: Props) {
  const capturedSlugs = new Set(vehicleImages.map((img) => img.image_type))

  const required = shotlistItems.filter((item) => item.is_required)
  const optional = shotlistItems.filter((item) => !item.is_required)

  const completedRequired = required.filter((item) => capturedSlugs.has(item.slug)).length
  const pct = required.length > 0 ? Math.round((completedRequired / required.length) * 100) : 100

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex-1 bg-gray-200 rounded-full h-2 overflow-hidden">
          <div
            className={cn(
              'h-2 rounded-full transition-all duration-500',
              pct === 100 ? 'bg-green-500' : pct > 50 ? 'bg-yellow-500' : 'bg-red-400',
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="text-sm font-medium text-gray-700">{pct}% complete</span>
      </div>

      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Required Shots</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {required.map((item) => {
            const done = capturedSlugs.has(item.slug)
            return (
              <div
                key={item.id}
                className={cn(
                  'flex items-center gap-2 px-3 py-2 rounded-lg text-sm',
                  done ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-500',
                )}
              >
                {done
                  ? <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                  : <Circle className="w-4 h-4 text-gray-300 shrink-0" />}
                <span className="truncate">{item.name}</span>
              </div>
            )
          })}
        </div>
      </div>

      {optional.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Optional Shots</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {optional.map((item) => {
              const done = capturedSlugs.has(item.slug)
              return (
                <div
                  key={item.id}
                  className={cn(
                    'flex items-center gap-2 px-3 py-2 rounded-lg text-sm',
                    done ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-400',
                  )}
                >
                  {done
                    ? <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                    : <Circle className="w-4 h-4 text-gray-200 shrink-0" />}
                  <span className="truncate">{item.name}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
```

### Step 4: Create src/components/vehicle/SpecsPanel.tsx
```typescript
import type { Vehicle } from '@/types/vehicle'

interface Props {
  vehicle: Vehicle
}

function Row({ label, value }: { label: string; value?: string | number | null }) {
  if (value == null || value === '') return null
  return (
    <div className="flex justify-between py-2 border-b border-gray-100 last:border-0">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-900">{value}</span>
    </div>
  )
}

export function SpecsPanel({ vehicle }: Props) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4 space-y-1">
      <Row label="Make" value={vehicle.make} />
      <Row label="Model" value={vehicle.model} />
      <Row label="Trim" value={vehicle.trim} />
      <Row label="Year" value={vehicle.year} />
      <Row label="VIN" value={vehicle.vin} />
      <Row label="Plate" value={vehicle.plate} />
      <Row label="Odometer" value={vehicle.odometer != null ? `${vehicle.odometer.toLocaleString()} km` : null} />
      <Row label="Exterior Color" value={vehicle.exterior_color} />
      <Row label="Interior Color" value={vehicle.interior_color} />
      <Row label="Listing Type" value={vehicle.listing_type} />
      <Row label="Status" value={vehicle.status} />
    </div>
  )
}
```

### Step 5: Implement VehicleDetailPage
```typescript
// src/pages/Dashboard/VehicleDetailPage.tsx
import { useState } from 'react'
import { useParams, Link } from 'react-router'
import { ArrowLeft, Pencil, Share2, Copy } from 'lucide-react'
import { useVehicleDetail, useVehicleImages, useDefaultShotlist } from '@/hooks/useVehicleDetail'
import { ImageGallery } from '@/components/vehicle/ImageGallery'
import { SpecsPanel } from '@/components/vehicle/SpecsPanel'
import { ShotChecklist } from '@/components/vehicle/ShotChecklist'
import { useDeleteImage } from '@/hooks/useImageManagement'
import { cn } from '@/lib/cn'

type Tab = 'gallery' | 'specs' | 'shotlist'

export function VehicleDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [tab, setTab] = useState<Tab>('gallery')
  const [copied, setCopied] = useState(false)

  const { data: vehicle, isLoading } = useVehicleDetail(id!)
  const { data: images = [] } = useVehicleImages(id!)
  const { data: shotlist } = useDefaultShotlist()
  const { mutate: deleteImage } = useDeleteImage(id!)

  if (isLoading) {
    return <div className="p-6 animate-pulse">Loading…</div>
  }
  if (!vehicle) {
    return <div className="p-6 text-red-600">Vehicle not found.</div>
  }

  const title = [vehicle.year, vehicle.make, vehicle.model, vehicle.trim].filter(Boolean).join(' ') || 'Vehicle'

  const copyShareLink = () => {
    const url = `${window.location.origin}/vehicles/${id}`
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const TABS: { key: Tab; label: string }[] = [
    { key: 'gallery', label: `Gallery (${images.length})` },
    { key: 'specs', label: 'Specs' },
    { key: 'shotlist', label: 'Shot Checklist' },
  ]

  return (
    <div className="p-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link to="/dashboard/vehicles" className="text-gray-500 hover:text-gray-900">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-xl font-bold text-gray-900 flex-1">{title}</h1>
        <button
          onClick={copyShareLink}
          className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-indigo-600 border border-gray-200 px-3 py-1.5 rounded-lg transition-colors"
          title="Copy shareable link"
        >
          {copied ? <Copy className="w-4 h-4 text-green-600" /> : <Share2 className="w-4 h-4" />}
          {copied ? 'Copied!' : 'Share'}
        </button>
        <Link
          to={`/dashboard/vehicles/${id}/edit`}
          className="flex items-center gap-1.5 text-sm bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Pencil className="w-4 h-4" />
          Edit
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200 mb-6">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              'px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px',
              tab === key
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-900',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'gallery' && (
        <div className="space-y-4">
          <ImageGallery
            images={images}
            vehicleId={id!}
            onDeleteImage={(imgId) => deleteImage({ vehicleId: id!, imageId: imgId })}
            canEdit
          />
          {/* Web note: video upload requires phone camera — view only if media_urls exist */}
          {(vehicle as { media_urls?: string[] }).media_urls?.length ? (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Videos</h3>
              <div className="grid gap-3">
                {(vehicle as { media_urls: string[] }).media_urls.map((url: string) => (
                  <video key={url} src={url} controls className="w-full rounded-lg max-h-72 bg-black" />
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-2">
                Video upload requires the Senna mobile app.
              </p>
            </div>
          ) : null}
        </div>
      )}

      {tab === 'specs' && <SpecsPanel vehicle={vehicle} />}

      {tab === 'shotlist' && shotlist && (
        <ShotChecklist shotlistItems={shotlist.items} vehicleImages={images} />
      )}
    </div>
  )
}
```

### Step 6: Create src/hooks/useImageManagement.ts (needed by detail page)
```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { uploadVehicleImage, deleteVehicleImage } from '@/api/images'
import { vehicleImagesKey } from './useVehicleDetail'

export function useUploadImage(vehicleId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (formData: FormData) => uploadVehicleImage(vehicleId, formData),
    onSuccess: () => qc.invalidateQueries({ queryKey: vehicleImagesKey(vehicleId) }),
  })
}

export function useDeleteImage(vehicleId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ vehicleId: vId, imageId }: { vehicleId: string; imageId: string }) =>
      deleteVehicleImage(vId, imageId),
    onSuccess: () => qc.invalidateQueries({ queryKey: vehicleImagesKey(vehicleId) }),
  })
}
```

### Step 7: Type-check
```bash
npm run type-check
# Expected: no errors
```

### Step 8: Commit
```bash
git add -A
git commit -m "feat: vehicle detail page with gallery, specs, shot checklist, and share link"
```

---

## Task 7: Create Vehicle Form with Catalog Autocomplete

**Spec:**
- Purpose: Form for creating a new vehicle; cascading Year → Make → Model → Trim selects pull from Catalog API; on trim selection, shows a spec preview and stores the `vehicle_configuration_id`
- Inputs: Catalog API GraphQL queries; `POST /my/vehicles`
- Outputs: `VehicleCreatePage` with working Catalog cascading selects

**Files:**
- Modify: `src/pages/Dashboard/VehicleCreatePage.tsx`
- Create: `src/components/vehicle/CatalogSelector.tsx`
- Create: `src/hooks/useCatalogSelects.ts`

### Step 1: Create src/hooks/useCatalogSelects.ts
```typescript
import { useQuery } from '@apollo/client'
import {
  AVAILABLE_YEARS,
  AVAILABLE_MAKES,
  AVAILABLE_MODELS,
  AVAILABLE_TRIMS,
  VEHICLE_CONFIGURATION,
  LIST_VEHICLE_CONFIGURATIONS,
} from '@/catalog/queries'

export function useAvailableYears() {
  return useQuery<{ availableYears: number[] }>(AVAILABLE_YEARS)
}

export function useAvailableMakes(year: number | null) {
  return useQuery<{ availableMakes: string[] }>(AVAILABLE_MAKES, {
    variables: { year },
    skip: year == null,
  })
}

export function useAvailableModels(year: number | null, make: string | null) {
  return useQuery<{ availableModels: string[] }>(AVAILABLE_MODELS, {
    variables: { year, make },
    skip: year == null || make == null,
  })
}

export function useAvailableTrims(year: number | null, make: string | null, model: string | null) {
  return useQuery<{ availableTrims: string[] }>(AVAILABLE_TRIMS, {
    variables: { year, make, model },
    skip: year == null || make == null || model == null,
  })
}

export function useVehicleConfigurationId(
  year: number | null,
  make: string | null,
  model: string | null,
  trim: string | null,
) {
  return useQuery<{
    listVehicleConfigurations: { items: Array<{ id: string; make: string; model: string; trim: string; year: number }> }
  }>(LIST_VEHICLE_CONFIGURATIONS, {
    variables: { input: { year, make, model, trim, limit: 1 } },
    skip: year == null || make == null || model == null || trim == null,
  })
}
```

### Step 2: Create src/components/vehicle/CatalogSelector.tsx
```typescript
import { useState } from 'react'
import { useAvailableYears, useAvailableMakes, useAvailableModels, useAvailableTrims, useVehicleConfigurationId } from '@/hooks/useCatalogSelects'

interface Selected {
  year: number | null
  make: string | null
  model: string | null
  trim: string | null
  configurationId: string | null
}

interface Props {
  value: Selected
  onChange: (selected: Selected) => void
}

function Select({
  label,
  value,
  options,
  onChange,
  loading,
  disabled,
}: {
  label: string
  value: string | number | null
  options: (string | number)[]
  onChange: (v: string) => void
  loading?: boolean
  disabled?: boolean
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <select
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled || loading}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-gray-50 disabled:text-gray-400"
      >
        <option value="">{loading ? 'Loading…' : `Select ${label}`}</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
    </div>
  )
}

export function CatalogSelector({ value, onChange }: Props) {
  const { year, make, model, trim } = value

  const { data: yearsData, loading: yearsLoading } = useAvailableYears()
  const { data: makesData, loading: makesLoading } = useAvailableMakes(year)
  const { data: modelsData, loading: modelsLoading } = useAvailableModels(year, make)
  const { data: trimsData, loading: trimsLoading } = useAvailableTrims(year, make, model)
  const { data: configData } = useVehicleConfigurationId(year, make, model, trim)

  const configId = configData?.listVehicleConfigurations?.items?.[0]?.id ?? null

  const setYear = (v: string) => onChange({ year: v ? parseInt(v) : null, make: null, model: null, trim: null, configurationId: null })
  const setMake = (v: string) => onChange({ ...value, make: v || null, model: null, trim: null, configurationId: null })
  const setModel = (v: string) => onChange({ ...value, model: v || null, trim: null, configurationId: null })
  const setTrim = (v: string) => {
    onChange({ ...value, trim: v || null, configurationId: configId })
  }

  // Update configId when query resolves
  if (trim && configId && configId !== value.configurationId) {
    onChange({ ...value, configurationId: configId })
  }

  return (
    <div className="grid grid-cols-2 gap-4">
      <Select
        label="Year"
        value={year}
        options={(yearsData?.availableYears ?? []).slice().sort((a, b) => b - a)}
        onChange={setYear}
        loading={yearsLoading}
      />
      <Select
        label="Make"
        value={make}
        options={makesData?.availableMakes ?? []}
        onChange={setMake}
        loading={makesLoading}
        disabled={year == null}
      />
      <Select
        label="Model"
        value={model}
        options={modelsData?.availableModels ?? []}
        onChange={setModel}
        loading={modelsLoading}
        disabled={make == null}
      />
      <Select
        label="Trim"
        value={trim}
        options={trimsData?.availableTrims ?? []}
        onChange={setTrim}
        loading={trimsLoading}
        disabled={model == null}
      />
      {configId && (
        <div className="col-span-2 text-xs text-indigo-600 bg-indigo-50 rounded px-2 py-1">
          Catalog configuration found (ID: {configId.slice(0, 8)}…)
        </div>
      )}
    </div>
  )
}
```

### Step 3: Implement VehicleCreatePage
```typescript
// src/pages/Dashboard/VehicleCreatePage.tsx
import { useState } from 'react'
import { useNavigate, Link } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createVehicle } from '@/api/vehicles'
import { VEHICLES_KEY } from '@/hooks/useMyVehicles'
import { CatalogSelector } from '@/components/vehicle/CatalogSelector'

const schema = z.object({
  vin: z.string().optional(),
  plate: z.string().optional(),
  price: z.number({ coerce: true }).positive().optional(),
  odometer: z.number({ coerce: true }).int().nonnegative().optional(),
  exterior_color: z.string().optional(),
  interior_color: z.string().optional(),
})
type FormValues = z.infer<typeof schema>

export function VehicleCreatePage() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [catalog, setCatalog] = useState({
    year: null as number | null,
    make: null as string | null,
    model: null as string | null,
    trim: null as string | null,
    configurationId: null as string | null,
  })

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  const { mutateAsync, error } = useMutation({
    mutationFn: createVehicle,
    onSuccess: () => qc.invalidateQueries({ queryKey: VEHICLES_KEY }),
  })

  const onSubmit = async (values: FormValues) => {
    if (!catalog.year || !catalog.make || !catalog.model || !catalog.trim) {
      alert('Please select Year, Make, Model, and Trim from the Catalog.')
      return
    }

    const vehicle = await mutateAsync({
      ...values,
      year: catalog.year,
      make: catalog.make,
      model: catalog.model,
      trim: catalog.trim,
      ...(catalog.configurationId ? { vehicle_configuration_id: catalog.configurationId } : {}),
    })
    navigate(`/dashboard/vehicles/${vehicle.id}`)
  }

  return (
    <div className="p-6 max-w-2xl">
      <div className="flex items-center gap-4 mb-6">
        <Link to="/dashboard/vehicles" className="text-gray-500 hover:text-gray-900">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-xl font-bold text-gray-900">Add Vehicle</h1>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-4">
          Failed to create vehicle. Please try again.
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Vehicle Configuration</h2>
          <CatalogSelector value={catalog} onChange={setCatalog} />
        </div>

        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Details</h2>
          <div className="grid grid-cols-2 gap-4">
            {[
              { name: 'vin' as const, label: 'VIN', type: 'text' },
              { name: 'plate' as const, label: 'Plate', type: 'text' },
              { name: 'price' as const, label: 'Price (USD)', type: 'number' },
              { name: 'odometer' as const, label: 'Odometer (km)', type: 'number' },
              { name: 'exterior_color' as const, label: 'Exterior Color', type: 'text' },
              { name: 'interior_color' as const, label: 'Interior Color', type: 'text' },
            ].map(({ name, label, type }) => (
              <div key={name}>
                <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                <input
                  type={type}
                  step={type === 'number' ? 'any' : undefined}
                  {...register(name)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                {errors[name] && <p className="text-red-600 text-xs mt-1">{errors[name]?.message}</p>}
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-indigo-600 text-white rounded-lg py-2.5 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
        >
          {isSubmitting ? 'Creating…' : 'Create Vehicle'}
        </button>
      </form>
    </div>
  )
}
```

### Step 4: Type-check
```bash
npm run type-check
# Expected: no errors
```

### Step 5: Commit
```bash
git add -A
git commit -m "feat: create vehicle form with Catalog API cascading selects (Year/Make/Model/Trim)"
```

---

## Task 8: Edit Vehicle Form

**Spec:**
- Purpose: Edit the mutable fields of a vehicle (price, colors, odometer, status). Make/Model/Year/Trim are immutable after creation.
- Inputs: `GET /my/vehicles/:id` → pre-fill form; `PUT /my/vehicles/:id`
- Outputs: `VehicleEditPage` with pre-filled form

**Files:**
- Modify: `src/pages/Dashboard/VehicleEditPage.tsx`

### Step 1: Implement VehicleEditPage
```typescript
// src/pages/Dashboard/VehicleEditPage.tsx
import { useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateVehicle } from '@/api/vehicles'
import { useVehicleDetail, vehicleDetailKey } from '@/hooks/useVehicleDetail'
import { VEHICLES_KEY } from '@/hooks/useMyVehicles'

const STATUS_OPTIONS = [
  { value: 1, label: 'Draft' },
  { value: 2, label: 'Active' },
  { value: 3, label: 'Sold' },
  { value: 4, label: 'Inactive' },
]

const schema = z.object({
  price: z.number({ coerce: true }).positive().optional(),
  odometer: z.number({ coerce: true }).int().nonnegative().optional(),
  exterior_color: z.string().optional(),
  interior_color: z.string().optional(),
  status_id: z.number({ coerce: true }).int().optional(),
})
type FormValues = z.infer<typeof schema>

export function VehicleEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { data: vehicle, isLoading } = useVehicleDetail(id!)

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  useEffect(() => {
    if (!vehicle) return
    reset({
      price: vehicle.price ? parseFloat(vehicle.price) : undefined,
      odometer: vehicle.odometer ?? undefined,
      exterior_color: vehicle.exterior_color ?? '',
      interior_color: vehicle.interior_color ?? '',
      status_id: vehicle.status_id,
    })
  }, [vehicle, reset])

  const { mutateAsync, error } = useMutation({
    mutationFn: (data: FormValues) => updateVehicle(id!, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: VEHICLES_KEY })
      qc.invalidateQueries({ queryKey: vehicleDetailKey(id!) })
      navigate(`/dashboard/vehicles/${id}`)
    },
  })

  if (isLoading) return <div className="p-6 animate-pulse">Loading…</div>
  if (!vehicle) return <div className="p-6 text-red-600">Vehicle not found.</div>

  const title = [vehicle.year, vehicle.make, vehicle.model, vehicle.trim].filter(Boolean).join(' ')

  return (
    <div className="p-6 max-w-2xl">
      <div className="flex items-center gap-4 mb-6">
        <Link to={`/dashboard/vehicles/${id}`} className="text-gray-500 hover:text-gray-900">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Edit Vehicle</h1>
          <p className="text-sm text-gray-500">{title}</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-4">
          Failed to save changes.
        </div>
      )}

      <form onSubmit={handleSubmit((v) => mutateAsync(v))} className="space-y-6">
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Listing Details</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Price (USD)</label>
              <input type="number" step="any" {...register('price')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              {errors.price && <p className="text-red-600 text-xs mt-1">{errors.price.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Odometer (km)</label>
              <input type="number" {...register('odometer')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Exterior Color</label>
              <input type="text" {...register('exterior_color')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Interior Color</label>
              <input type="text" {...register('interior_color')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select {...register('status_id')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                {STATUS_OPTIONS.map(({ value, label }) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <button type="submit" disabled={isSubmitting}
          className="w-full bg-indigo-600 text-white rounded-lg py-2.5 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50">
          {isSubmitting ? 'Saving…' : 'Save Changes'}
        </button>
      </form>
    </div>
  )
}
```

### Step 2: Commit
```bash
git add -A
git commit -m "feat: edit vehicle form with pre-filled fields and status selector"
```

---

## Task 9: Image Upload Panel

**Spec:**
- Purpose: Allow users to upload images from disk (web file picker, not camera) for a vehicle, with image_type selection from the shotlist
- Inputs: `GET /api/v1/shotlists/default` for image_type options; `POST /my/vehicles/:id/images` (multipart)
- Outputs: Image upload UI on the vehicle detail page gallery tab
- Note: Video upload is intentionally NOT supported on web; a note is shown explaining the mobile app is required

**Files:**
- Create: `src/components/vehicle/ImageUploader.tsx`
- Modify: `src/pages/Dashboard/VehicleDetailPage.tsx` (add uploader below gallery)

### Step 1: Create src/components/vehicle/ImageUploader.tsx
```typescript
import { useRef, useState } from 'react'
import { Upload, X } from 'lucide-react'
import { useUploadImage } from '@/hooks/useImageManagement'
import { useDefaultShotlist } from '@/hooks/useVehicleDetail'

interface Props {
  vehicleId: string
}

export function ImageUploader({ vehicleId }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [imageType, setImageType] = useState('')
  const [preview, setPreview] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)

  const { mutate: upload, isPending, error, reset: resetMutation } = useUploadImage(vehicleId)
  const { data: shotlist } = useDefaultShotlist()

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
    resetMutation()
  }

  const handleUpload = () => {
    if (!file || !imageType) return
    const fd = new FormData()
    fd.append('file', file)
    fd.append('image_type', imageType)
    upload(fd, {
      onSuccess: () => {
        setFile(null)
        setPreview(null)
        setImageType('')
        if (fileInputRef.current) fileInputRef.current.value = ''
      },
    })
  }

  const slugOptions = shotlist?.items.map((item) => ({ value: item.slug, label: item.name })) ?? []

  return (
    <div className="border border-dashed border-indigo-200 bg-indigo-50/50 rounded-xl p-4 space-y-3">
      <h3 className="text-sm font-semibold text-gray-700">Upload Image</h3>

      {error && (
        <div className="text-red-600 text-xs bg-red-50 rounded px-2 py-1">Upload failed. Check file type/size (max 10MB).</div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Shot Type</label>
          <select
            value={imageType}
            onChange={(e) => setImageType(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm"
          >
            <option value="">Select type…</option>
            {slugOptions.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
            <option value="other">Other</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">File</label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="w-full text-sm text-gray-600 file:mr-2 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:bg-indigo-600 file:text-white hover:file:bg-indigo-700"
          />
        </div>
      </div>

      {preview && (
        <div className="relative inline-block">
          <img src={preview} alt="preview" className="h-24 w-auto rounded-lg object-cover border border-gray-200" />
          <button
            onClick={() => { setPreview(null); setFile(null) }}
            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      <div className="flex items-center justify-between">
        <p className="text-xs text-gray-400">
          Video upload requires the <strong>Senna mobile app</strong>.
        </p>
        <button
          onClick={handleUpload}
          disabled={!file || !imageType || isPending}
          className="flex items-center gap-1.5 bg-indigo-600 text-white text-xs px-3 py-1.5 rounded-lg hover:bg-indigo-700 disabled:opacity-40"
        >
          <Upload className="w-3 h-3" />
          {isPending ? 'Uploading…' : 'Upload'}
        </button>
      </div>
    </div>
  )
}
```

### Step 2: Add ImageUploader to VehicleDetailPage gallery tab
In `src/pages/Dashboard/VehicleDetailPage.tsx`, inside the `tab === 'gallery'` block, add `<ImageUploader vehicleId={id!} />` below the `<ImageGallery />` component.

```typescript
// In VehicleDetailPage.tsx, inside: {tab === 'gallery' && (
//   <div className="space-y-4">
//     <ImageGallery ... />
      <ImageUploader vehicleId={id!} />  {/* add this line */}
//   </div>
// )}
```

Also add the import: `import { ImageUploader } from '@/components/vehicle/ImageUploader'`

### Step 3: Type-check
```bash
npm run type-check
# Expected: no errors
```

### Step 4: Commit
```bash
git add -A
git commit -m "feat: image upload panel with shot type selector; note re video requiring mobile app"
```

---

## Task 10: Profile Page + Final Polish

**Spec:**
- Purpose: Show user profile; fix any remaining type errors; add 404 fallback; ensure app is usable end-to-end

**Files:**
- Modify: `src/pages/Dashboard/ProfilePage.tsx`
- Create: `src/hooks/useProfile.ts`

### Step 1: Create src/hooks/useProfile.ts
```typescript
import { useQuery } from '@tanstack/react-query'
import { fetchProfile } from '@/api/auth'
import { useAuthStore } from '@/stores/authStore'

export function useProfile() {
  const setProfile = useAuthStore((s) => s.setProfile)
  return useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const profile = await fetchProfile()
      setProfile(profile)
      return profile
    },
  })
}
```

### Step 2: Implement ProfilePage
```typescript
// src/pages/Dashboard/ProfilePage.tsx
import { useProfile } from '@/hooks/useProfile'

export function ProfilePage() {
  const { data: profile, isLoading } = useProfile()

  if (isLoading) return <div className="p-6 animate-pulse">Loading…</div>
  if (!profile) return <div className="p-6 text-red-600">Could not load profile.</div>

  const fields = [
    { label: 'Email', value: profile.email },
    { label: 'Username', value: profile.username },
    { label: 'First Name', value: profile.first_name },
    { label: 'Last Name', value: profile.last_name },
    { label: 'Phone', value: profile.phone },
  ]

  return (
    <div className="p-6 max-w-lg">
      <h1 className="text-xl font-bold text-gray-900 mb-6">Profile</h1>
      <div className="bg-white rounded-xl border border-gray-100 p-5 space-y-3">
        {fields.filter((f) => f.value).map(({ label, value }) => (
          <div key={label} className="flex justify-between py-2 border-b border-gray-100 last:border-0">
            <span className="text-sm text-gray-500">{label}</span>
            <span className="text-sm font-medium text-gray-900">{value}</span>
          </div>
        ))}
      </div>
      <p className="text-xs text-gray-400 mt-4">
        To edit your profile information, use the Senna mobile app.
      </p>
    </div>
  )
}
```

### Step 3: Final type-check and lint
```bash
npm run type-check
npm run lint
# Expected: no errors
```

### Step 4: Final smoke test
```bash
npm run dev
# Manual checklist:
# [ ] /login → login with test credentials → redirects to /dashboard/vehicles
# [ ] Vehicle list shows cards with status badges
# [ ] Click View → detail page loads with gallery/specs/shotlist tabs
# [ ] Shot checklist shows captured vs missing angles
# [ ] Click Add Vehicle → Catalog selects populate Year/Make/Model/Trim
# [ ] Upload image → appears in gallery
# [ ] Edit vehicle → price/color/status can be changed
# [ ] Copy Share Link → clipboard contains vehicle URL
# [ ] Sign out → redirected to /login
```

### Step 5: Commit
```bash
git add -A
git commit -m "feat: profile page, final polish — Senna-UI MVP complete"
```

---

## Plan Verification Checklist

Run `/essentials-execute @plan.md` to implement this plan. Pre-flight verification runs automatically before implementation begins.

After execution, run `/essentials-check @plan.md` to verify the implementation matches this plan.

### Wiring Manifest
| Interface | Implementation | Registration | Plan Task |
|-----------|----------------|--------------|-----------|
| REST API client | `src/api/client.ts::apiClient` | Imported by all `src/api/*.ts` modules | Task 2 |
| Auth store | `src/stores/authStore.ts::useAuthStore` | Zustand `persist` → `localStorage` | Task 3 |
| Protected routes | `src/components/auth/ProtectedRoute.tsx` | Wraps `/dashboard` in `router.tsx` | Tasks 3–4 |
| GraphQL client | `src/catalog/apolloClient.ts::catalogClient` | `<ApolloProvider>` in `main.tsx` | Task 2 |
| TanStack Query | `QueryClient` in `main.tsx` | `<QueryClientProvider>` in `main.tsx` | Task 4 |
| Vehicle queries | `src/hooks/useMyVehicles.ts`, `useVehicleDetail.ts` | Used in page components | Tasks 5–6 |
| Catalog selects | `src/hooks/useCatalogSelects.ts` | Used in `CatalogSelector.tsx` | Task 7 |
| Image upload | `src/components/vehicle/ImageUploader.tsx` | Rendered inside `VehicleDetailPage` gallery tab | Task 9 |

### Regression Hotspots
| # | Behavior | Old Location | New Location | Plan Task | Verified |
|---|----------|-------------|-------------|-----------|----------|
| 1 | JWT claims shape | `Senna-API/middleware/auth_middleware.go` | `src/lib/jwt.ts::decodeJwt` | Task 3 | [ ] |
| 2 | Image upload is multipart with `image_type` required | `Senna-API/handlers/vehicle_image_handler.go:27` | `src/api/images.ts::uploadVehicleImage` + `ImageUploader.tsx` | Task 9 | [ ] |
| 3 | Individual user endpoints require `user_type=individual` in JWT | `Senna-API/server/server.go:102` | `ProtectedRoute` + auth store | Task 3 | [ ] |
| 4 | CORS: API allows `http://localhost:5173` in LOCAL mode | `Senna-API/server/server.go:corsMiddleware` | `.env.local` VITE_API_URL | Task 1 | [ ] |

### Contract Matrix
| Endpoint | Expected Request | Expected Response | Plan Task |
|----------|-----------------|-------------------|-----------|
| `POST /auth/login` | `{email, password}` | `{token}` | Task 3 |
| `GET /my/vehicles` | Bearer JWT | `Vehicle[]` | Task 5 |
| `POST /my/vehicles` | `CreateVehicleRequest` + Bearer | `Vehicle` | Task 7 |
| `PUT /my/vehicles/:id` | `UpdateVehicleRequest` + Bearer | `Vehicle` | Task 8 |
| `POST /my/vehicles/:id/images` | `multipart/form-data` (file + image_type) | `VehicleImage` | Task 9 |
| `DELETE /my/vehicles/:id/images/:imgId` | Bearer | `204 No Content` | Task 6 |
| `GET /shotlists/default` | Bearer | `ShotlistWithItems` | Task 6 |
| Catalog: `availableYears` | GQL query | `[Int!]!` | Task 7 |

### External Dependencies (Runtime)
| Dependency | Type | Endpoint/Connection | Auth Method | Integration Test Script | Verified? |
|------------|------|---------------------|-------------|-------------------------|-----------|
| Senna-API | REST | `http://localhost:8080` | JWT Bearer | `curl http://localhost:8080/health` | [ ] |
| Senna-Catalog | GraphQL | `http://localhost:8081/query` | None (open) | `curl -X POST .../query -d '{"query":"{availableYears}"}'` | [ ] |
| DigitalOcean Spaces / MinIO | S3-compat CDN | `http://localhost:9000` (local) | SPACES_ACCESS_KEY | Image CDN URLs from vehicle response | [ ] |

### Credential Source Inventory
| Credential | Runtime Source | Path/Key | Rotation? | Verified in New Code |
|------------|---------------|----------|-----------|----------------------|
| JWT token | `localStorage` | `senna_token` | On expiry (auto logout) | `src/stores/authStore.ts` |
| Senna-API URL | `import.meta.env.VITE_API_URL` | `.env.local` | No | `src/api/client.ts` |
| Catalog URL | `import.meta.env.VITE_CATALOG_URL` | `.env.local` | No | `src/catalog/apolloClient.ts` |
