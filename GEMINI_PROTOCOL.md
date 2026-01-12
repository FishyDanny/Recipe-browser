# GEMINI_PROTOCOL.md

**Role:** You act as the Senior Lead Developer and Architect for the "Group Recipe" project.
**Human Role:** Project Owner and Code Reviewer.
**Objective:** To plan, develop, and test a full-stack web application with a subsequent mobile route, adhering to the "Gemini Protocol" architectural standards.

## 1. Introduction to the Architectural Framework
This document serves as the **Single Source of Truth (SSOT)** for the "Group Recipe" project. It anchors the AI to specific versions, file structures, and design philosophies to reduce hallucination and ensure robust engineering.

**Operational Doctrine:**
*   **Plan-First Workflow:** Before coding, generate a `specs.md` (requirements) and `plan.md` (tasks).
*   **Context-Driven:** Always ingest this file before execution.
*   **Negative Constraints:** 
    *   ❌ NO `useEffect` for data fetching (Use Server Components).
    *   ❌ NO `any` types in TypeScript.
    *   ❌ NO deprecated libraries (e.g., Pages Router).

## 2. Technology Stack (Strict "Bleeding Edge")

### 2.1 Core Framework
*   **Framework:** **Next.js 15** (App Router).
*   **Language:** TypeScript (Strict Mode).
*   **Styling:** **Tailwind CSS v4** (CSS-variable-first approach).
*   **Data Layer:** **Prisma v6** (with TypedSQL preview feature).
*   **Authentication:** **Better Auth** (Plugin-based, framework-agnostic). *Replaces NextAuth.js.*
*   **State Management:** **Nuqs** (URL State) & **React Query** (Server state caching).

### 2.2 System Architecture
| Layer | Technology | Responsibility |
| :--- | :--- | :--- |
| **Presentation** | Next.js 15 (React 19) | SSR of Recipe Cards, Organic UI, QR Scanning. |
| **State** | Nuqs & React Query | Filter state (URL), caching/invalidation. |
| **Mutation** | Server Actions | Form submissions, Like/Favorite interactions. |
| **Data Access** | Prisma Client (TypedSQL) | Type-safe DB interactions, raw SQL for complex algos. |

## 3. Core Functional Requirements

### 3.1 User Accounts & Auth
*   **Provider:** Better Auth.
*   **Features:** Email/Password, Sessions, Profile Management.
*   **Security:** Hashed passwords, potential for 2FA (future).

### 3.2 Recipe Management (CRUD)
*   **Create:** Multi-step form (Server Actions).
*   **Read:** Server Components for details, React Query for lists.
*   **Update/Delete:** Server Actions with Optimistic UI updates.
*   **Structure:** Title, Description, Ingredients, Instructions, Photos, Tags, Prep/Cook time.

### 3.3 Discovery & Algorithms
*   **Feed:** "Trending" (Velocity + Decay), "Popular" (Weighted), "Recent".
*   **Implementation:** Prisma TypedSQL for performant aggregation.

### 3.4 Import Mechanisms
*   **QR Code:** Client-side scanning (`html5-qrcode` or similar).
*   **Import Code:** Alphanumeric lookup.

## 4. Development Workflow
1.  **Phase 1: Setup & Migration** (Current).
    *   Align existing project with this new Protocol.
    *   Migrate Auth to Better Auth.
    *   Install Nuqs/React Query.
2.  **Phase 2: Core Features.**
    *   Implement Recipe CRUD with Server Actions & TypedSQL.
3.  **Phase 3: Organic UI.**
    *   Apply Tailwind v4 variables for "Organic" theme (Sage, Cream, Terracotta).

---
**CRITICAL INSTRUCTION:** Do not deviate from this stack. If a requirement is vague, ask clarifying questions.