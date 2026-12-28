# Krikbuzz Live --- Architecture

## 1. System overview

``` mermaid
flowchart TD
    Browser["React + Vite client"]
    API["Express REST API"]
    WS["WebSocket hub (ws)"]
    Sim["Live match simulator"]
    AI["Gemini API<br/>gemini-3.5-flash-lite"]
    DB[("MongoDB")]
    Browser -->|"HTTP /api/*"| API
    Browser <-->|"WS /ws?matchId=&since="| WS
    API --> DB
    Sim -->|"persist delivery"| DB
    Sim -->|"broadcast ball"| WS
    API -->|"chat / commentary events"| WS
    API -->|"moderation, Q&A"| AI
    Sim -->|"sampled commentary"| AI
    WS -->|"ordered ball + chat + commentary events"| Browser
```

The frontend uses REST for initial data and user actions, and WebSocket
for live delivery, chat and commentary events. The backend persists
match data in MongoDB. The simulator generates the demo match
continuously.

## 2. Main backend responsibilities

  -----------------------------------------------------------------------
  Area                                Responsibility
  ----------------------------------- -----------------------------------
  `app.js`                            Express middleware, CORS and REST
                                      route mounting

  `server.js`                         Creates the HTTP server, connects
                                      the database, starts the simulator
                                      and attaches WebSocket handling

  `controllers/`                      HTTP request validation and
                                      application use cases

  `models/`                           Mongoose schemas and indexes

  `middleware/`                       JWT authentication, role
                                      authorization and chat rate
                                      limiting

  `services/matchSimulator.js`        Demo match creation, delivery
                                      generation, score updates, innings
                                      transitions and over completion

  `services/websocket.js`             Client subscriptions, ball
                                      broadcast, reconnect replay, chat
                                      and commentary broadcasts

  `services/commentaryService.js`     Sampled AI commentary and
                                      deterministic fallback

  `services/chatModeration.js`        AI moderation before chat
                                      persistence

  `controllers/askController.js`      Grounded match Q&A and refusal
                                      rules
  -----------------------------------------------------------------------

## 3. Data model

``` mermaid
erDiagram
    USER ||--o{ PREDICTION : submits
    USER ||--o{ CHAT : sends
    MATCH ||--o{ BALL : contains
    MATCH ||--o{ PREDICTION : receives
    MATCH ||--o{ CHAT : contains

    USER {
      ObjectId _id
      string name
      string email
      string password
      string role
    }
    MATCH {
      string _id
      string matchName
      string team1
      string team2
      string status
      number innings
      number inningsCycle
      string battingTeam
      number totalRuns
      number wickets
      number legalBalls
      number currentSeq
      number maxOvers
      array inningsScores
    }
    BALL {
      ObjectId _id
      string matchId
      number innings
      number inningsCycle
      number seq
      number over
      number ball
      number runs
      number extras
      string extraType
      boolean wicket
      boolean isLegal
      string commentary
      string commentaryStatus
    }
    PREDICTION {
      ObjectId _id
      string matchId
      ObjectId userId
      number innings
      number inningsCycle
      number over
      string bucket
      number points
      string status
    }
    CHAT {
      ObjectId _id
      string matchId
      ObjectId userId
      string userName
      string text
      date createdAt
    }
```

### Important indexes and invariants

-   `Ball`: unique `{ matchId: 1, seq: 1 }` prevents duplicate sequence
    numbers for a match.
-   `Prediction`: unique
    `{ matchId: 1, userId: 1, inningsCycle: 1, innings: 1, over: 1 }`
    enforces one prediction per fan per innings/over cycle.
-   Sequence numbers increase across the demo match, including innings
    transitions.
-   Overs are derived from legal deliveries only. Wides and no-balls do
    not increment `legalBalls`.
-   `inningsCycle` distinguishes repeated innings cycles when the
    continuously running demo loops.

## 4. Live delivery and reconnect replay

1.  The simulator creates a delivery and persists it as a `Ball`.
2.  It updates the `Match` score and sequence.
3.  The WebSocket hub broadcasts the ball to clients subscribed to that
    match.
4.  A client reconnects using `/ws?matchId=<id>&since=<seq>`.
5.  The server registers the client for live delivery, captures the
    latest sequence, queries stored balls after `since`, sorts them
    ascending, and sends the replay.
6.  Balls arriving while replay is in progress are buffered for that
    client and delivered after replay, before the connection switches to
    normal live delivery.

This design uses persisted sequence numbers as the replay source rather
than relying on transient socket messages alone.

## 5. Prediction scoring

-   A fan predicts the run bucket for the next unstarted over: `0-5`,
    `6-10`, or `11+`.
-   The controller derives the next eligible over from the latest stored
    delivery and rejects a late or incorrect-over prediction.
-   The unique database index prevents duplicate submissions for the
    same fan and over cycle.
-   When the over completes, the simulator totals runs plus extras for
    that over.
-   Exact bucket match earns 10 points; an adjacent bucket earns 3
    points.
-   The leaderboard aggregates points by user.

## 6. Authentication and authorization

-   Signup accepts `email`, `password` and `name`; it always creates a
    `fan`.
-   Passwords are hashed with bcrypt.
-   Login returns a JWT and user data.
-   Protected REST requests use `Authorization: Bearer <token>`.
-   The `protect` middleware verifies the token and loads the user.
-   `authorizeRoles("admin")` protects the simulator endpoint.
-   Fan chat is restricted to the `fan` role.

## 7. AI boundaries and fallback behavior

-   **Commentary:** the model receives delivery facts. Requests are
    sampled (currently every fourth sequence) to reduce quota
    consumption. Deterministic fallback commentary covers deliveries
    when AI is not called or fails.
-   **Moderation:** chat text is checked before it is persisted and
    broadcast. Rejected content returns HTTP `422`; moderation service
    failure is fail-closed.
-   **Ask the Match:** the server derives score, overs, run rate and
    recent deliveries from stored data. Some common questions are
    answered deterministically. Unsupported player-level statistics and
    winner predictions are refused. Other questions are sent to Gemini
    with the available match facts and a grounding instruction.

AI output is not the source of truth for score or sequence data. The
database and server-side calculations remain authoritative.

## 8. Trade-offs and known limitations

  -----------------------------------------------------------------------
  Decision                Benefit                 Trade-off / limitation
  ----------------------- ----------------------- -----------------------
  MongoDB persistence for Enables replay and      Query volume and
  deliveries              durable match history   indexes need tuning for
                                                  large histories

  Per-process generation  Prevents overlapping    Does not coordinate
  queue                   simulator writes in one multiple backend
                          process                 instances

  In-memory WebSocket     Simple low-latency      Each instance knows
  client registry         fan-out                 only its own connected
                                                  clients

  In-memory chat rate     Lightweight and simple  Limits reset on restart
  limiter                                         and are not shared
                                                  across instances

  Sequence-based replay   Reliable ordered        Large replay windows
                          recovery from stored    may need pagination or
                          balls                   retention policies

  Sampled AI commentary + Reduces latency and     Not every delivery
  fallback                model quota usage while receives a fresh
                          keeping commentary      AI-generated line
                          present                 

  Server-grounded Q&A and Reduces unsupported     Player-level and other
  refusals                statistical claims      unavailable data cannot
                                                  be answered

  No Redis in current     Fewer infrastructure    No cross-instance
  version                 dependencies            pub/sub or distributed
                                                  coordination
  -----------------------------------------------------------------------

## 9. Scaling path

For a larger audience or multiple backend instances:

1.  Move simulator leadership/locking to a distributed mechanism so only
    one authoritative generator advances a match.
2.  Add Redis pub/sub (or a managed message broker) to fan out ball,
    chat and commentary events across WebSocket instances.
3.  Replace the in-memory rate limiter with a shared Redis-backed
    limiter.
4.  Add WebSocket authentication and subscription authorization.
5.  Paginate replay and chat history; add retention and indexes based on
    observed query patterns.
6.  Add metrics for simulator lag, persistence latency, WebSocket
    fan-out, replay length, AI latency and quota errors.
7.  Add load tests for concurrent clients and reconnect storms.

These are future improvements, not claims about the current
implementation.
