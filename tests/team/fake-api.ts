import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";

type Block =
  | { type: "text"; text: string }
  | { type: "tool_use"; name: string; input: unknown };

export type ApiRequest = {
  model: string;
  system: unknown;
  tools?: { name: string }[];
  messages: { role: string; content: unknown }[];
};

/** A stand-in for the Claude API, so the real Claude Code can run for free. */
export async function startFakeApi(answer: (request: ApiRequest) => Block[]) {
  const requests: ApiRequest[] = [];
  const server = createServer(async (request, response) => {
    if (
      !request.url?.startsWith("/v1/messages?") ||
      request.method !== "POST"
    ) {
      response.writeHead(404).end("{}");
      return;
    }
    const body: ApiRequest = JSON.parse(await read(request));
    requests.push(body);
    response.writeHead(200, { "content-type": "text/event-stream" });
    for (const event of toEvents(body.model, answer(body))) {
      response.write(
        `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`,
      );
    }
    response.end();
  });
  await new Promise<void>((ready) => server.listen(0, "127.0.0.1", ready));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    requests,
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}

async function read(request: IncomingMessage) {
  let text = "";
  for await (const chunk of request) text += chunk;
  return text;
}

let lastId = 0;

function toEvents(model: string, blocks: Block[]) {
  const usage = { input_tokens: 10, output_tokens: 10 };
  const usesTool = blocks.some((block) => block.type === "tool_use");
  return [
    {
      type: "message_start",
      message: {
        id: `msg_${++lastId}`,
        type: "message",
        role: "assistant",
        model,
        content: [],
        stop_reason: null,
        stop_sequence: null,
        usage,
      },
    },
    ...blocks.flatMap((block, index) => [
      {
        type: "content_block_start",
        index,
        content_block:
          block.type === "text"
            ? { type: "text", text: "" }
            : {
                type: "tool_use",
                id: `toolu_${++lastId}`,
                name: block.name,
                input: {},
              },
      },
      {
        type: "content_block_delta",
        index,
        delta:
          block.type === "text"
            ? { type: "text_delta", text: block.text }
            : {
                type: "input_json_delta",
                partial_json: JSON.stringify(block.input),
              },
      },
      { type: "content_block_stop", index },
    ]),
    {
      type: "message_delta",
      delta: {
        stop_reason: usesTool ? "tool_use" : "end_turn",
        stop_sequence: null,
      },
      usage,
    },
    { type: "message_stop" },
  ];
}
