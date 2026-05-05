# RedNote MCP

Model Context Protocol (MCP) server for searching Xiaohongshu (RedNote) and listing the logged-in user's favorited notes.

## Scope

This documentation backfill covers the current `rednote-mcp` Git repository only. The parent task directory, `/Volumes/Portal_SSD/pojo`, is not itself a Git repository.

## Features

- Search Xiaohongshu notes by keyword.
- List the logged-in user's favorited notes.
- Reuse Xiaohongshu login cookies between runs.
- Return note text plus image resources through MCP content blocks.
- Fetch note details concurrently, limited to 3 workers for search/detail loading.

## Requirements

- Node.js 18 or newer.
- pnpm. This repository records `pnpm@10.7.1` in `package.json`.
- Playwright browser binaries.
- A Xiaohongshu account for authenticated access.

## Setup

```bash
pnpm install
pnpm exec playwright install
pnpm build
```

## Scripts

```bash
pnpm build   # Compile TypeScript into dist/
pnpm start   # Run node dist/index.js
pnpm dev     # Run TypeScript in watch mode
```

There are no `pnpm test` or `pnpm clean` scripts in the current `package.json`.

## MCP Client Configuration

Build the project before configuring an MCP client. The compiled server entry point is `dist/index.js`.

Claude Desktop config locations:

- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`

macOS or Linux example:

```json
{
  "mcpServers": {
    "rednote-mcp": {
      "command": "node",
      "args": ["/absolute/path/to/rednote-mcp/dist/index.js"]
    }
  }
}
```

Windows example:

```json
{
  "mcpServers": {
    "rednote-mcp": {
      "command": "node",
      "args": ["C:\\ABSOLUTE\\PATH\\TO\\rednote-mcp\\dist\\index.js"]
    }
  }
}
```

For other MCP clients, run the same built server file with stdio transport:

```bash
node dist/index.js
```

## Tools

### `search_xiaohongshu`

Searches Xiaohongshu for notes matching a query.

Parameters:

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `query` | string | required | Search query. |
| `count` | number | `10` | Number of notes to return. |

Output:

- A text header with the query and result count.
- One text block per note, including title, author, optional author description, interaction counts when available, content, tags, and original link.
- One resource block per image URL when images are available.
- Error responses are returned as MCP text content with `isError: true`.

Example request:

```text
Search Xiaohongshu for "Shanghai coffee" and return 5 notes.
```

### `list_favorites`

Lists notes favorited by the logged-in Xiaohongshu user.

Parameters:

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `count` | number | `20` | Number of favorited notes to return. |
| `fetchDetails` | boolean | `false` | When true, opens each note to extract full content, tags, images, and interaction counts. This is slower. |

Output:

- A text header with the number of favorited notes found.
- One text block per note, including title, author, link, and any details that were available.
- Image resource blocks when `fetchDetails` is true and image URLs are found.
- Error responses are returned as MCP text content with `isError: true`.

## Data Shape

The scraper returns `RedBookNote` objects internally:

```typescript
interface RedBookNote {
  title: string;
  content: string;
  author: string;
  authorDesc?: string;
  link: string;
  likes?: number;
  collects?: number;
  comments?: number;
  tags?: string[];
  images?: string[];
}
```

MCP clients receive formatted text blocks and image resource blocks rather than this raw interface directly.

## Login and Local Files

On first use, or when saved cookies are missing or expired, the server starts a headed Playwright browser and waits up to 5 minutes for manual Xiaohongshu login. After a successful login it saves cookies and future runs use headless browser sessions.

Generated local paths:

- `cookies/xiaohongshu-cookies.json`: saved Xiaohongshu cookies, created automatically.
- `dist/`: compiled JavaScript output from `pnpm build`.
- `results/`: supported by an internal helper for JSON result export, but the current MCP tools do not call that helper.

Do not commit generated cookies. Delete `cookies/` if login state is stale and you need to authenticate again.

## Project Structure

```text
rednote-mcp/
├── src/
│   ├── index.ts          # MCP server and tool registration
│   └── xiaohongshu.ts    # Playwright scraping and login logic
├── cookies/              # Generated cookie storage
├── dist/                 # Generated build output
├── package.json
├── tsconfig.json
└── README.md
```

## Troubleshooting

- Browser binaries are missing: run `pnpm exec playwright install`.
- Login prompt keeps appearing: delete `cookies/` and run the tool again so it can open a browser for a fresh login.
- MCP client cannot start the server: run `pnpm build` and verify the config points to `dist/index.js`.
- Requests time out: increase the MCP client timeout. Browser startup, login checks, scrolling, and detail extraction can take tens of seconds.
- Empty or partial results: Xiaohongshu page markup and anti-automation behavior can change; selectors may need updates.

## Limitations

- The server depends on Xiaohongshu's current web UI selectors.
- Favorites require a logged-in account and access to the profile favorites tab.
- Search/detail extraction uses browser automation and can be slower than an API.
- Concurrent detail loading is intentionally limited to reduce platform pressure.
- License metadata is currently inconsistent: [LICENSE](LICENSE) contains MIT terms, while `package.json` declares `ISC`. Resolve this before publishing or redistributing packages that depend on machine-readable license metadata.

## Disclaimer

This tool is for educational and research purposes. Respect Xiaohongshu's terms of service, privacy expectations, and rate limits.
