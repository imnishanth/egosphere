export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname !== "/chat") {
      return new Response("Not found. Use the /chat endpoint.", { status: 404 });
    }

    if (request.method !== "POST") {
      return new Response("Method Not Allowed. Use POST.", { status: 405 });
    }

    const { message, userId } = await request.json();
    if (!message || !userId) {
      return new Response("Missing 'message' or 'userId' in JSON body", { status: 400 });
    }

    // 1. Get the Durable Object stub for this user
    let id = env.EGOSPHERE_MEMORY.idFromName(userId);
    let stub = env.EGOSPHERE_MEMORY.get(id);

    // 2. Fetch user's current memories
    let memoryResponse = await stub.fetch(request.url.replace("/chat", "/get"));
    let memories = await memoryResponse.json();

    // 3. Construct the personalized system prompt
    let systemPrompt = "You are EgoSphere, a helpful personal AI assistant. ";
    if (Object.keys(memories).length > 0) {
      systemPrompt += "You are speaking to a user you know. You have learned the following facts or preferences about them: \n";
      systemPrompt += JSON.stringify(memories, null, 2);
      systemPrompt += "\nUse this information to personalize your response and be more helpful.";
    }

    // 4. Run the first LLM call to get the chat response
    const aiResponse = await env.AI.run("@cf/meta/llama-3-8b-instruct", {
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message },
      ],
      stream: false, // Set to true for streaming chat, but false is simpler for this logic
    });

    const chatReply = aiResponse.response || "I'm sorry, I couldn't process that.";

    // 5. In parallel (don't await this), run the second LLM call to extract new memories
    ctx.waitUntil((async () => {
      const extractionPrompt = `
        Analyze the following user message: "${message}"
        
        Did the user state a new personal fact, preference, or instruction for you to remember?
        Examples: "My name is...", "I prefer...", "My project is about...", "Remember this for later: ..."

        If YES, extract it as a single, flat JSON object.
        If NO, return an empty JSON object {}.
        
        JSON:
      `;
      
      try {
        const extractionAiResponse = await env.AI.run("@cf/meta/llama-3-8b-instruct", {
          messages: [
            { role: "system", content: "You are a JSON extraction bot. Only output valid JSON." },
            { role: "user", content: extractionPrompt },
          ],
        });

        // Clean the response to get just the JSON
        let jsonText = extractionAiResponse.response.match(/\{.*\}/s);
        if (jsonText) {
          let newMemory = JSON.parse(jsonText[0]);
          if (Object.keys(newMemory).length > 0) {
            // 6. Save the new memory to the Durable Object
            await stub.fetch(request.url.replace("/chat", "/set"), {
              method: "POST",
              body: JSON.stringify(newMemory),
            });
          }
        }
      } catch (e) {
        console.error("Memory extraction failed:", e);
      }
    })());

    // 7. Return the chat response to the user
    return new Response(JSON.stringify({ reply: chatReply }), {
      headers: { "Content-Type": "application/json" },
    });
  },
};