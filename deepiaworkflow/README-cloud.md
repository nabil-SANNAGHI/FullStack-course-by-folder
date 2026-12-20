# DeepAI Cloud Workflow — FullStack Course

## Overview

DeepAI Code cloud features are **runtime-accessible via MCP tools** during agent sessions.
No static configuration files or API keys are needed for the default free model.

## Available Cloud Features

| Feature | MCP Tool | Purpose |
|---------|----------|---------|
| **Thread launch** | `mcp__deepai-code__deepai_thread_launch` | Create worktree branches, root threads, scratch folders |
| **Orchestrator lookup** | `mcp__deepai-code__orchestrator_capabilities` | List providers, models, constraints, features |
| **Task delegation** | `mcp__deepai-code__delegate_task` | Delegate to child agents/subagents (cross-provider supported) |
| **Scheduled tasks** | `mcp__deepai-code__schedule_task` | Recurring work: interval, fixed_time, webhook |
| **Browser collaboration** | `mcp__deepai-code__preview_*` | Open/navigate/inspect/share pages; screenshots; click/type/scroll |
| **Agent messaging** | `mcp__deepai-code__send_message` / `broadcast_message` | Peer-to-peer durable messages; wait for response |
| **Secret request** | `mcp__deepai-code__request_secret` | User enters API tokens privately (never in chat) |
| **Task status check** | `mcp__deepai-code__task_status` | Poll/appwait for delegated task completion |

## Inherited Environment Settings

From `deepai_tool_call` environment read:

- **Server version**: 0.3.60
- **Platform**: macOS Darwin, arm64 laptop
- **Inherited model**: `deepai/nemotron-3.5-lightning-free` (free, no authentication)
- **Runtime mode**: `full-access`
- **Interaction mode**: `default`
- **Background profile**: `balanced`

**No API keys or secrets required** for the default model. If a task requires a different provider/model, use `mcp__deepai-code__request_secret` for private key entry.

## Branch-Specific Notes: `deepiaworkflow`

- Based on commit `805cd6d Chapter 3.6 plan` — same as `chapter-3.6` (already merged into `main`)
- Contains Part 3 Next.js chapters (3.1–3.11 complete on `main`)
- Used for isolated workflow development without affecting `main`
- All Part 3 quality gates pass: `check-book`, `check-refs`, `typecheck:examples`, `npm test`

## How to Use Cloud Features from This Branch

```javascript
// 1. Check available models/providers
const capabilities = await deepai_tool_call('mcp__deepai-code__orchestrator_capabilities', {});

// 2. Launch a new worktree thread
const thread = await deepai_tool_call('mcp__deepai-code__deepai_thread_launch', {
  title: 'Feature branch',
  workspaceStrategy: { type: 'worktree', baseRef: 'main', branch: 'my-feature' },
  message: 'Implement the feature'
});

// 3. Schedule a recurring check
await deepai_tool_call('mcp__deepai-code__schedule_task', {
  prompt: 'Run npm test in acme-orders/',
  schedule: { type: 'interval', everyMs: 300000 },  // every 5 minutes
  title: 'acme-orders health check'
});

// 4. Browse and inspect a page
await deepai_tool_call('mcp__deepai-code__preview_open', {
  url: 'http://localhost:3000/',
  open: true,
  show: true
});
const snapshot = await deepai_tool_call('mcp__deepai-code__preview_snapshot', {
  tabId: '<from-preview-status>',
  includeImage: false
});
```

## What's NOT Needed

- ❌ `.env` files with API keys (free model used by default)
- ❌ `vercel.json` or deployment config (course is source-only, not deployed)
- ❌ `next.config.ts` changes for cloud access (already configured for Next.js 16)
- ❌ Additional gitignored patterns (existing `.gitignore` is sufficient)

## Version References

- Next.js: 16.4.6 (course/versions.md)
- React: 19.3.1
- TypeScript: 6.0.3
- Node.js: 26.13.1

All versions verified 2026-12-04 and pinned in `course/versions.md`.