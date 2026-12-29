import { createServer } from "node:http";

/** Stands in for the AI service: says what it is told, and keeps what it was sent. */
export async function openAi() {
  const ai = {
    sent: [] as string[],
    /** The next answers. Null is a failure. */
    reply: null as object | null,
    close: () => server.close(),
  };
  const server = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => (body += chunk));
    request.on("end", () => {
      ai.sent.push(body);
      response.setHeader("content-type", "application/json");
      if (!ai.reply) {
        response.statusCode = 400;
        response.end(
          JSON.stringify({
            type: "error",
            error: { type: "invalid_request_error", message: "test" },
          }),
        );
        return;
      }
      response.end(
        JSON.stringify({
          id: "msg_test",
          type: "message",
          role: "assistant",
          model: "test",
          content: [{ type: "text", text: JSON.stringify(ai.reply) }],
          stop_reason: "end_turn",
          stop_sequence: null,
          usage: { input_tokens: 10, output_tokens: 10 },
        }),
      );
    });
  });
  await new Promise<void>((resolve) =>
    server.listen(
      Number(process.env.APP_TEST_AI_PORT ?? 2527),
      "127.0.0.1",
      resolve,
    ),
  );
  return ai;
}
