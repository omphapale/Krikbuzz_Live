# Krikbuzz Live

A real-time cricket match centre built with **React, Vite, Node.js,
Express, MongoDB, WebSocket (`ws`) and Gemini AI**.

Krikbuzz Live provides a live scoreboard, ordered ball-by-ball updates,
fan predictions and leaderboard, moderated fan chat, AI-assisted
commentary, and "Ask the Match".

## Features and status

  ---------------------------------------------------------------------------------
  Feature                 Status                  Notes
  ----------------------- ----------------------- ---------------------------------
  Health check            Implemented             `GET /api/health`

  Fan signup and login    Implemented             JWT bearer authentication;
                                                  passwords hashed with bcrypt

  Fan/admin roles         Implemented             Public signup always creates a
                                                  `fan`; admin role is assigned
                                                  manually

  Live match simulator    Implemented             Demo match ID: `demo`; generates
                                                  deliveries continuously

  Scoreboard              Implemented             Runs, wickets, legal-ball overs,
                                                  run rate and innings

  Ball persistence and    Implemented             Each delivery is stored with an
  sequence                                        increasing `seq`

  WebSocket live feed     Implemented             `/ws?matchId=<id>&since=<seq>`;
                                                  missed balls replay in sequence

  Predictions             Implemented             One prediction per fan/over;
                                                  exact bucket = 10 points,
                                                  adjacent bucket = 3

  Leaderboard             Implemented             Aggregated prediction points

  Fan chat                Implemented             Authenticated fan chat, 5
                                                  messages per 10 seconds per user,
                                                  AI moderation

  AI commentary           Implemented with        Commentary is stored for every
                          fallback                ball; AI generation is sampled to
                                                  limit API usage

  Ask the Match           Implemented with limits Answers from stored match data;
                                                  unsupported player statistics and
                                                  winner predictions are refused

  Responsive frontend     Implemented             React UI with live match,
                                                  predictions, chat and Q&A

  Redis / multi-instance  Not implemented         Simulator queue, WebSocket client
  coordination                                    registry and rate limiter are
                                                  process-local

  Historical chat         Not implemented         New chat is broadcast live; no
  retrieval                                       chat-history endpoint is
                                                  currently exposed
  ---------------------------------------------------------------------------------

## Tech stack

-   Frontend: React, Vite, React Router, Tailwind CSS, Axios, Lucide
-   Backend: Node.js, Express
-   Database: MongoDB Atlas with Mongoose
-   Authentication: JWT and bcrypt
-   Realtime: WebSocket using `ws`
-   AI: Google Gemini via `@google/genai`

## Project structure

``` text
KrikBuzz/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── app.js
│   ├── server.js
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── components/
    │   ├── context/
    │   ├── hooks/
    │   ├── pages/
    │   └── services/
    └── package.json
```

## Local setup

### Prerequisites

-   Node.js (use a current LTS release)
-   npm
-   MongoDB database / MongoDB Atlas connection string
-   Google Gemini API key for AI features

### 1. Clone the repository

``` bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd KrikBuzz
```

### 2. Configure the backend

``` bash
cd backend
npm install
```

Copy `.env.example` to `.env` and fill in the values:

``` env
PORT=3000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>/<database>
JWT_SECRET=replace_with_a_long_random_secret
GEMINI_API_KEY=your_gemini_api_key
CLIENT_URL=http://localhost:5173
```

Never commit `.env` or real credentials.

### 3. Start the backend

``` bash
npx nodemon server.js
```

If nodemon is not installed locally, use:

``` bash
node server.js
```

The backend listens on `process.env.PORT || 3000`.

Verify:

``` text
GET http://localhost:3000/api/health
```

Expected response:

``` json
{ "status": "ok" }
```

### 4. Configure and start the frontend

Open a second terminal:

``` bash
cd frontend
npm install
npm run dev
```

Open the Vite URL printed in the terminal, normally:

``` text
http://localhost:5173
```

The Vite development proxy should forward `/api` requests to
`http://localhost:3000` and `/ws` WebSocket connections to
`ws://localhost:3000`.

## Environment variables

### Backend `.env.example`

``` env
PORT=3000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>/<database>
JWT_SECRET=replace_with_a_long_random_secret
GEMINI_API_KEY=your_gemini_api_key
CLIENT_URL=http://localhost:5173
```

-   `PORT`: HTTP server port. Hosting platforms may provide this
    automatically.
-   `MONGODB_URI`: MongoDB connection string.
-   `JWT_SECRET`: private signing secret for JWTs. Use a strong, unique
    value.
-   `GEMINI_API_KEY`: Google Gemini API key used by AI services.
-   `CLIENT_URL`: frontend origin allowed by the current CORS
    configuration. The current `app.js` allows `http://localhost:5173`
    in code; set this variable to the deployed frontend origin when
    deploying, but the CORS code must also be configured to read it
    before it will take effect.

### Frontend production variables

The current frontend uses relative `/api` and same-host WebSocket URLs,
with the Vite proxy for local development. For a separate
frontend/backend deployment, configure the frontend API and WebSocket
base URLs to point to the deployed backend and ensure the frontend
service code reads those variables. Do not assume the Vite development
proxy exists in production.

## Test logins

No real test account credentials are committed in this repository.
Create a fan account using the signup page or API.

### Fan account

1.  Open the app and create an account.
2.  Sign in with the same email and password.
3.  The public signup endpoint always creates a `fan` role.

### Admin account

For local evaluation, first create an account through signup, then
promote that account directly in the MongoDB database using an
authorized database session:

``` javascript
db.users.updateOne(
  { email: "admin@example.com" },
  { $set: { role: "admin" } }
);
```

Replace `admin@example.com` with the account email you created. Sign out
and sign in again after changing the role so the client receives a fresh
login response/token.

**Do not use the example email as a real credential.** Do not publish
real passwords or API keys in this README.

## Required API endpoints

  --------------------------------------------------------------------------------------------------
  Method                  Endpoint                               Purpose
  ----------------------- -------------------------------------- -----------------------------------
  `GET`                   `/api/health`                          Health check

  `POST`                  `/api/auth/signup`                     Create a fan account; body:
                                                                 `{ "email", "password", "name" }`

  `POST`                  `/api/auth/login`                      Login; body:
                                                                 `{ "email", "password" }`

  `GET`                   `/api/matches`                         List matches

  `GET`                   `/api/matches/:id/balls?since=<seq>`   Fetch balls after a sequence number

  `POST`                  `/api/matches/:id/predictions`         Submit a prediction; body:
                                                                 `{ "innings", "over", "bucket" }`

  `GET`                   `/api/matches/:id/leaderboard`         Get prediction leaderboard

  `POST`                  `/api/matches/:id/chat`                Send fan chat; body: `{ "text" }`

  `POST`                  `/api/matches/:id/ask`                 Ask a match question; body:
                                                                 `{ "question" }`

  `POST`                  `/api/matches/:id/simulate`            Admin-only simulator control
  --------------------------------------------------------------------------------------------------

Use `Authorization: Bearer <token>` for protected endpoints. The
prediction bucket must be one of `0-5`, `6-10`, or `11+`. The demo match
ID is `demo`.

### WebSocket

Connect to:

``` text
/ws?matchId=<id>&since=<seq>
```

Use `ws://` locally and `wss://` over HTTPS. Ball events have
`type: "ball"` and an increasing integer `seq`. On reconnect, send the
last sequence received as `since`; the server replays later stored balls
in ascending sequence order before switching the connection to live
delivery.

## Quick smoke-test checklist

-   [ ] `GET /api/health` returns `{ "status": "ok" }`.
-   [ ] Signup creates a fan account.
-   [ ] Login returns a token and user.
-   [ ] A fan token can access protected fan features.
-   [ ] The demo scoreboard updates as balls are generated.
-   [ ] Two browser sessions receive live ball updates.
-   [ ] Reconnecting with a prior `since` value replays missed balls in
    order.
-   [ ] A prediction can be submitted for the next unstarted over.
-   [ ] The leaderboard reflects scored predictions after the over
    completes.
-   [ ] Fan chat is delivered to another connected client.
-   [ ] Ask the Match can answer a supported question such as "What is
    the current score?"

## AI usage log

  -------------------------------------------------------------------------
  Area                    AI use                    Guardrails / current
                                                    behavior
  ----------------------- ------------------------- -----------------------
  Ball commentary         Gemini model              Commentary is based on
                          `gemini-3.5-flash-lite`   ball data. AI
                          through `@google/genai`   generation is sampled
                                                    (currently every fourth
                                                    sequence) to reduce
                                                    quota usage;
                                                    deterministic fallback
                                                    commentary is used for
                                                    other balls or when AI
                                                    generation fails.
                                                    Commentary is stored
                                                    with the ball and
                                                    broadcast separately.

  Chat moderation         Gemini model              Message is moderated
                          `gemini-3.5-flash-lite`   before it is saved and
                                                    broadcast. Rejected
                                                    messages return HTTP
                                                    `422`. If moderation
                                                    service is unavailable,
                                                    the current
                                                    implementation fails
                                                    closed and returns a
                                                    service error rather
                                                    than silently accepting
                                                    the message.

  Ask the Match           Gemini model              The controller computes
                          `gemini-3.5-flash-lite`   facts from stored
                          plus server-computed      match/ball data and
                          match facts               handles some questions
                                                    deterministically.
                                                    Unsupported
                                                    player-level statistics
                                                    and winner-prediction
                                                    questions are refused
                                                    rather than fabricated.
  -------------------------------------------------------------------------

AI availability depends on the Gemini API key, model availability and
project quota. Commentary has a deterministic fallback; moderation and
free-form Q&A may return an error when the AI service is unavailable or
quota is exhausted.

## Known limitations

-   The in-memory simulator queue, WebSocket client registry and chat
    rate limiter are single-process mechanisms. They do not coordinate
    across multiple backend instances.
-   Redis pub/sub and horizontal multi-instance guarantees are not
    implemented.
-   Chat is broadcast live, but a chat-history retrieval endpoint is not
    currently part of the API.
-   WebSocket connections are not independently authenticated in the
    current implementation.
-   Commentary AI generation is sampled rather than making a model
    request for every delivery; fallback commentary still covers each
    ball.
-   Player-level statistics are not available to Ask the Match.

## Security notes

-   Keep `.env` out of version control.
-   Use a strong `JWT_SECRET`.
-   Use a restricted MongoDB database user.
-   Public signup must not accept a caller-supplied role.
-   The admin role should only be granted through a trusted
    administrative process.
