# Support Chat

An AI customer support chat app. Users sign up, log in, chat with an AI assistant, and find their past conversations saved. Each user can also create up to two private custom chatbots that answer from documents they upload.

- **Client:** React, Vite, TypeScript, Tailwind, React Router, TanStack Query
- **Server:** Node.js, Express, TypeScript, Mongoose, Zod
- **Database:** MongoDB Atlas (data, original files, vector and full-text search)
- **AI:** OpenRouter free models (chat and embeddings)

> **Note:** the brief asks for a minimal app, so it is built from as few parts as possible: one database (MongoDB holds the data, uploaded files and search), one AI client, no build step on the server, and plain code instead of frameworks such as LangChain or a job queue.

## Run it

You need Docker, a MongoDB Atlas cluster (the free tier works) and an OpenRouter API key (free, from https://openrouter.ai/keys).

1. Clone the repository:
   ```bash
   git clone https://github.com/AnirveshArcot/virallens.git
   cd virallens
   ```

2. Create the server's two environment files:
   ```bash
   cp server/.env.example server/.env.dev
   cp server/.env.example server/.env.prod
   ```
   Fill in the same three values in both files, and change `NODE_ENV` to `production` in `server/.env.prod`.

   | Variable | Value |
   |---|---|
   | `MONGODB_URI` | Your Atlas connection string, including a database name |
   | `JWT_SECRET` | Any random string of 32+ characters (`openssl rand -hex 32`) |
   | `OPENROUTER_API_KEY` | Your OpenRouter API key |

   In Atlas, allow your IP address under **Network Access**.

3. Start the app in one of the two modes:

   **Development** (edits under `client/src` and `server/src` apply immediately):
   ```bash
   docker compose up
   ```

   **Production** (built client, no file watching, `Secure` cookies):
   ```bash
   docker compose -f docker-compose.yml -f docker-compose.prod.yml up
   ```

4. Open http://localhost:5173 and sign up. The first start takes a minute or two while Docker installs the dependencies.

To switch modes, stop with Ctrl+C and run the other command. To stop and remove the containers: `docker compose down`.

### Environments

| | Development | Production |
|---|---|---|
| Server settings | `server/.env.dev` | `server/.env.prod` locally; the host's environment variables when deployed |
| Server | Restarts on file changes | Plain `npm start` |
| Client | Vite dev server with hot reload | Static build served by `vite preview` |
| Login cookies | Sent over HTTP | `Secure` (HTTPS, or `localhost` in Chrome and Firefox; not Safari) |

The env files are ignored by git. Only development mode needs `server/.env.dev`; only production mode needs `server/.env.prod`.

### Without Docker

```bash
cd server && npm install && npm run dev     # http://localhost:4000
cd client && npm install && npm run dev     # http://localhost:5173
```

## Search indexes (custom chatbots only)

Custom chatbots search their documents with two Atlas search indexes on the `chunks` collection. The server creates both on startup. If your cluster does not allow that, the server logs a warning, and you create them once by hand in Atlas under **Atlas Search → Create Search Index → JSON editor**:

**Vector Search index named `chunk_vector`**
```json
{
  "fields": [
    { "type": "vector", "path": "embedding", "numDimensions": 1024, "similarity": "cosine" },
    { "type": "filter", "path": "userId" },
    { "type": "filter", "path": "chatbotId" }
  ]
}
```

**Atlas Search index named `chunk_text`**
```json
{
  "mappings": {
    "dynamic": false,
    "fields": {
      "text": { "type": "string" },
      "userId": { "type": "objectId" },
      "chatbotId": { "type": "objectId" }
    }
  }
}
```

`numDimensions` must equal `EMBEDDING_DIMENSIONS`. If you change the embedding model, the server resizes the vector index on startup, and documents embedded with the old model must be uploaded again. The default support chatbot works without these indexes.

## How it works

### Authentication

- Passwords are hashed with bcrypt.
- Login sets two httpOnly cookies: a 15-minute access JWT and a 7-day refresh token. JavaScript cannot read either.
- When the access token expires, the client calls `/auth/refresh` once and repeats the request.
- Each refresh token works once and is stored only as a hash. If a used token appears again, it has been stolen, so that whole login is revoked.
- The browser only talks to the client's own origin; `/api` is proxied to the server. Cookies are therefore same-origin and `SameSite=Lax`.

### Chat

- `POST /chat/send` saves the message, calls the model, and streams the reply back as Server-Sent Events.
- Every conversation and message is stored with its user id, and every query filters by it.

### Custom chatbots

1. **Upload.** The original file is stored in GridFS and the upload returns at once.
2. **Processing (background).** Text is extracted, split into overlapping 1000-character chunks, embedded, and stored. Each chunk carries its user, chatbot and document ids.
3. **Asking.** The question is searched two ways, by meaning (vector search) and by words (full-text search), both limited to that user's chatbot. The two result lists are merged by reciprocal rank fusion, and the top 5 passages go into the prompt.
4. **Answering.** The reply lists its source passages. If the documents do not cover the question, the chatbot says so and answers from general knowledge.
5. **Deleting** a document deletes its chunks and its file. Deleting a chatbot deletes its documents and conversations.

## API

All routes are under `/api`. Everything except signup, login and refresh needs a logged-in user.

| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/signup` | Create an account and log in |
| POST | `/auth/login` | Log in |
| POST | `/auth/refresh` | Get a new access token |
| POST | `/auth/logout` | Log out |
| GET | `/auth/me` | The current user |
| POST | `/chat/send` | Send a message; the reply is streamed |
| GET | `/chat/history` | The user's conversations |
| GET | `/chat/history/:conversationId` | Messages of one conversation |
| DELETE | `/chat/history/:conversationId` | Delete a conversation |
| GET, POST | `/chatbots` | List or create custom chatbots (maximum 2) |
| PATCH, DELETE | `/chatbots/:chatbotId` | Edit or delete a chatbot |
| GET, POST | `/chatbots/:chatbotId/documents` | List documents; add a file or pasted text |
| PUT, DELETE | `/chatbots/:chatbotId/documents/:documentId` | Replace or delete a document |
| POST | `/chatbots/:chatbotId/documents/:documentId/retry` | Process a failed document again |
| GET | `/chatbots/:chatbotId/documents/:documentId/file` | Download the original file |

`POST /chat/send` takes `{ message, conversationId?, chatbotId? }` and emits these events: `meta`, `token` (many), `sources` (custom chatbots), then `done` or `error`.

## Project layout

```
server/src/
  config.ts          environment variables and every tunable limit
  app.ts, index.ts   Express app; startup
  common/            auth middleware, errors, rate limits, API types
  auth/              signup, login, token rotation
  chat/              conversations, messages, the streamed reply
  chatbots/          custom chatbots
  documents/         upload, text extraction, chunking, ingestion
  ai/                OpenRouter client, prompts, hybrid retrieval

client/src/
  api/               one file per server feature; http.ts (Axios), stream.ts (SSE)
  auth/              login and signup page, protected route
  chat/              chat page, message list, input, typing indicator, sources
  chatbots/          chatbot form, documents page
  layout/            sidebar and page frame
```

## Deploying

**Server on Render** (Web Service)

- Root directory `server`, build command `npm install`, start command `npm start`
- Environment: everything from `server/.env.prod`, set in Render's dashboard
- In Atlas **Network Access**, allow `0.0.0.0/0` (Render's free tier has no fixed IP)

**Client on Vercel**

- Root directory `client` (Vite is detected automatically)
- In `client/vercel.json`, replace `YOUR-RENDER-SERVICE` with your Render service name. Vercel then forwards `/api` to the server, which keeps the cookies same-origin.

## Limits

| Limit | Value |
|---|---|
| Custom chatbots per user | 2 |
| Documents per chatbot | 10 |
| File size | 5 MB (PDF, .docx, .txt, .md) |
| Message length | 4000 characters |
| Rate limits | 10 login or signup attempts per 15 minutes per IP; 20 messages and 10 uploads per minute per user |

All of them are set in `server/src/config.ts` and `server/src/common/rateLimit.ts`.
