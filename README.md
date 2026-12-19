# ApiFlow

A lightweight, browser-based API client for building, sending and organizing HTTP requests. Try an endpoint, inspect the response, and save the request into a workspace so it is there next time.

You can start using it right away as a guest. Sign in later and your local work is moved into your account.

## Features

- **Request builder**: pick a method (GET, POST, PUT, PATCH, DELETE), enter a URL, and fill in Params, Headers and Body. Params and headers are key/value rows you can switch on and off individually.
- **Response viewer**: status, response time, size and body, with a one-click copy button. API errors and network failures are shown differently, so you can tell "the API said 500" from "the request never got there".
- **Server-side proxy**: requests go through `/api/send`, so you don't run into browser CORS limits when testing an API.
- **Workspaces**: group saved requests by project or API. Create, rename and delete workspaces and the requests inside them.
- **Accounts**: register and log in with email and password. Sessions use a JWT that lasts 7 days, and passwords are hashed with bcrypt.
- **Guest mode**: no account needed. Your workspaces and requests are kept in the browser's `localStorage`, and are copied into your account the first time you sign in (duplicates are skipped).
- **Recent requests**: a sidebar list of what you've sent lately, including requests you never saved.
- **Light, dark and system themes.**

## Tech stack

- [Next.js](https://nextjs.org/) 16 (App Router) with React 19 and TypeScript
- [Tailwind CSS](https://tailwindcss.com/) 4
- [MongoDB](https://www.mongodb.com/) with [Mongoose](https://mongoosejs.com/)
- [Zustand](https://zustand-demo.pmnd.rs/) for client state
- [Zod](https://zod.dev/) for request validation
- `bcryptjs` and `jsonwebtoken` for authentication
- [Lucide](https://lucide.dev/) icons

## Getting started

### Prerequisites

- Node.js 20.9 or later
- A MongoDB database, for example a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster or a local instance

### Installation

```bash
git clone https://github.com/karimkmsa/ApiFlow.git
cd ApiFlow
npm install
```

### Environment variables

Create a `.env.local` file in the project root:

```env
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/<database>
JWT_SECRET=replace-with-a-long-random-string
```

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string. |
| `JWT_SECRET` | Yes | Secret used to sign login tokens. Use a long random value. |
| `ALLOW_PRIVATE_TARGETS` | No | Set to `1` to let a production build send requests to private or local addresses. See [Notes on the proxy](#notes-on-the-proxy). |

You can generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Run it

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run build` | Create a production build. |
| `npm run start` | Serve the production build. |
| `npm run lint` | Run ESLint. |

## Usage

1. Open the app and choose a method, then enter a full `http://` or `https://` URL.
2. Add query params, headers or a body in the tabs under the URL bar.
3. Click **Send Request** and read the response below.
4. Save the request into a workspace to keep it. As a guest it is stored in your browser; when signed in it is stored in your account.

## API routes

The app exposes a small JSON API. Everything except `/api/send` and the auth routes needs an `Authorization: Bearer <token>` header.

| Route | Methods | Purpose |
| --- | --- | --- |
| `/api/auth/register` | `POST` | Create an account. |
| `/api/auth/login` | `POST` | Log in and receive a token. |
| `/api/auth/me` | `GET` | Get the signed-in user. |
| `/api/workspaces` | `GET`, `POST` | List or create workspaces. |
| `/api/workspaces/:id` | `GET`, `PATCH`, `DELETE` | Read, update or delete a workspace. |
| `/api/workspaces/:id/requests` | `GET`, `POST` | List or save requests in a workspace. |
| `/api/requests/:id` | `PATCH`, `DELETE` | Update or delete a saved request. |
| `/api/send` | `POST` | Forward a request to the target API and return the response. |

## Notes on the proxy

`/api/send` makes the outgoing request from the server, so a few limits apply:

- Only `http` and `https` URLs are accepted.
- Requests time out after 20 seconds.
- Response bodies over 1,000,000 characters are truncated.
- In a production build, requests to localhost and private network ranges (such as `127.x`, `10.x`, `192.168.x`, `172.16-31.x` and link-local addresses) are blocked, so a deployed instance can't be used to reach its host's internal network. This is off in development. Set `ALLOW_PRIVATE_TARGETS=1` only if you run ApiFlow privately and need it.

## Project structure

```
src/
├── app/                 # Pages and API routes (App Router)
│   ├── (auth)/          # Login and register pages
│   ├── api/             # auth, workspaces, requests and send routes
│   └── workspaces/      # Workspace list and detail pages
├── components/          # UI: layout, request, response, workspace
├── hooks/               # Request form, save, auth prompt and logout hooks
├── lib/                 # MongoDB connection, auth helpers, guest storage
├── models/              # Mongoose models: User, Workspace, ApiRequest
├── store/               # Zustand stores: auth, workspaces, recents, theme
├── types/               # Shared TypeScript types
└── utils/               # API client and request sender
```

## Contributing

Issues and pull requests are welcome. Please run `npm run lint` before opening a pull request.

## License

No license has been added to this repository yet. Add a `LICENSE` file to state how others may use the code.
