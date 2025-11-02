export class EgoSphereMemory {
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }

  // Handle HTTP requests from the main Worker
  async fetch(request) {
    let url = new URL(request.url);
    let path = url.pathname;

    switch (path) {
      case "/get":
        // Get all memories
        let memories = await this.state.storage.get("memories") || {};
        return new Response(JSON.stringify(memories), {
          headers: { "Content-Type": "application/json" },
        });

      case "/set":
        // Add or update a memory
        if (request.method === "POST") {
          let currentMemories = await this.state.storage.get("memories") || {};
          let newMemory = await request.json();
          let updatedMemories = { ...currentMemories, ...newMemory };
          
          await this.state.storage.put("memories", updatedMemories);
          return new Response(JSON.stringify(updatedMemories), {
            headers: { "Content-Type": "application/json" },
          });
        }
        return new Response("Method Not Allowed", { status: 405 });

      case "/clear":
        // Utility to wipe memory
        await this.state.storage.deleteAll();
        return new Response("Memory cleared", { status: 200 });

      default:
        return new Response("Not found", { status: 404 });
    }
  }
}