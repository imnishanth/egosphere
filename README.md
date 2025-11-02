# egosphere

**EgoSphere** is a personal AI chat agent built on the Cloudflare stack. It's designed to not only answer questions but to learn and remember your personal preferences, facts, and goals over time.

## Features

* **Personalized Chat:** Uses Llama 3 on Workers AI for conversation.
* **Persistent Memory:** Powered by Durable Objects, each user has a unique memory that stores facts and preferences.
* **Active Learning:** A 2-step LLM process where the AI both responds to the user and *extracts* new memories from the conversation in parallel.
* **Serverless:** Built entirely on Cloudflare Workers, Durable Objects, and Pages.

## Tech Stack

* **AI (LLM):** Cloudflare Workers AI (Llama 3)
* **Workflow:** Cloudflare Workers
* **Memory/State:** Cloudflare Durable Objects
* **Frontend:** Cloudflare Pages (serving a simple HTML/JS chat client)

## How to Run

### 1. Local Development

1.  **Clone the repository:**
    ```bash
    git clone [https://github.com/imnishanth/egosphere](https://github.com/imnishanth/egosphere)
    cd egosphere
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Run the Worker locally:**
    This will start `wrangler` in local mode, simulating the Worker and Durable Object.
    ```bash
    npx wrangler dev
    ```
    The worker will be available at `http://localhost:8787`.

### 2. Testing Components

You can test the backend components using `curl`.

**Test the Chat Endpoint (with memory):**

* This `curl` command simulates a user with `userId: "user_001"` sending a message.
* The worker will create a Durable Object for `"user_001"` and store memories.

```bash
# First message: The AI learns your preference
curl -X POST http://localhost:8787/chat \
-H "Content-Type: application/json" \
-d '{
      "message": "Please remember that I prefer all summaries to be in bullet points.",
      "userId": "user_001"
    }'

# Second message: Test if the AI remembers
curl -X POST http://localhost:8787/chat \
-H "Content-Type: application/json" \
-d '{
      "message": "Summarize the concept of photosynthesis for me.",
      "userId": "user_001"
    }'