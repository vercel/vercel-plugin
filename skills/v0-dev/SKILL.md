---
name: v0-dev
description: v0 API and SDK guidance. Use when integrating the v0 TypeScript SDK, retrieving files from a v0 chat, working with existing v0 API v1 chats, or connecting an agent to v0 through MCP.
metadata:
  priority: 5
  docs:
    - "https://v0.app/docs/api/v2"
    - "https://v0.app/docs/api/v2/reference/chats/download-chat-files"
    - "https://v0.app/docs/api/v2/guides/mcp-server"
    - "https://v0.app/docs/api/v2/guides/migrating-from-v1-to-v2"
    - "https://v0.app/docs/api/v1/reference/chats/download-version"
  sitemap: "https://v0.app/sitemap.xml"
  pathPatterns: []
  importPatterns:
    - "v0"
    - "@v0-sdk/react"
  bashPatterns:
    - '\bnpm\s+(install|add)\s+v0\b'
    - '\b(?:pnpm|bun)\s+(add|install)\s+v0\b'
  promptSignals:
    phrases:
      - "v0 api"
      - "v0 sdk"
      - "v0 mcp"
      - "download v0 chat"
      - "download v0 source"
      - "v0 chat files"
    anyOf:
      - "v0"
      - "v0.app"
    minScore: 6
retrieval:
  aliases:
    - v0
    - v0 API
    - v0 SDK
    - v0 MCP
    - download v0 source
  intents:
    - integrate the v0 API
    - use the v0 TypeScript SDK
    - download v0 chat files
    - connect to v0 with MCP
  entities:
    - v0 API v2
    - v0 API v1
    - v0 TypeScript SDK
    - v0 MCP server
---

# v0 API and SDK

Use the current `v0` package and API v2 for new integrations. Keep the v0 API key on the server; never expose it in browser code or client-side configuration.

```ts
import { v0 } from "v0";

const result = await v0.chats.downloadFiles({ chatId });
if (result.error) throw new Error(result.error.message);
```

Check the installed SDK's types and the current API reference for response details. The SDK's non-streaming calls return a result with `data` or `error`.

## Download chat source

For an API v2 chat, `v0.chats.downloadFiles({ chatId })` downloads the chat's current source as a ZIP. The matching API endpoint is `GET /v2/chats/{chatId}/files/download`; authenticate API requests with `V0_API_KEY`. This downloads the chat's current files, not a selected version. After sending a message, wait until the assistant message's `filesStatus` is `ready` before downloading, or the archive may contain the previous state.

The v0 MCP server does not expose binary downloads, including `chats.downloadFiles`. If connected through MCP, use `chats.getFiles` to read source files, or use the SDK/API from a server-side integration when a ZIP archive is required. Do not invent or configure an MCP download tool.

## Existing API v1 chats

API v2 cannot operate on older API v1 chats. Do not pass a v1 chat ID to the v2 download operation or assume that changing the endpoint migrates the chat.

To retrieve a specific v1 version, use the documented v1 download endpoint with that chat ID and version ID:

```text
GET https://api.v0.dev/v1/chats/{chatId}/versions/{versionId}/download?format=zip&includeDefaultFiles=true
Authorization: Bearer $V0_API_KEY
```

This is a version-specific v1 download and still requires a v0 API key. If migrating the app to v2, create a new v2 chat from the downloaded ZIP; v2 does not convert the old chat record or its history. Keep the old chat and version IDs as metadata if they are needed for traceability.

## v0 MCP

Configure the remote MCP server at `https://v0.app/api/mcp`. The connection authenticates with OAuth: the user signs in to v0 and approves the account or team. Do not put `V0_API_KEY` or another bearer token in MCP client configuration. MCP authentication is separate from API-key authentication used by server-side SDK/API requests.

MCP exposes v0 API v2 operations such as chat creation and file reads, but not binary ZIP downloads. Discover the available tools from the connected MCP server rather than assuming every SDK method is exposed.

## References

- [v0 API v2](https://v0.app/docs/api/v2)
- [Download chat files (v2)](https://v0.app/docs/api/v2/reference/chats/download-chat-files)
- [Use v0 from an MCP client](https://v0.app/docs/api/v2/guides/mcp-server)
- [Migrate from v1 to v2](https://v0.app/docs/api/v2/guides/migrating-from-v1-to-v2)
- [Download a version (v1)](https://v0.app/docs/api/v1/reference/chats/download-version)
