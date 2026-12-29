import { createServer, type Socket } from "node:net";

/** A tiny mail server that keeps what it receives, so nothing really goes out. */
export async function openMailbox() {
  const letters: string[] = [];
  const talk = (socket: Socket) => {
    let data = false;
    let text = "";
    socket.setEncoding("utf8");
    socket.write("220 test\r\n");
    socket.on("data", (chunk: string) => {
      text += chunk;
      if (data) {
        if (!text.endsWith("\r\n.\r\n")) return;
        letters.push(text);
        data = false;
      } else if (!text.endsWith("\r\n")) return;
      else if (/^DATA/i.test(text)) {
        data = true;
        socket.write("354 go on\r\n");
        text = "";
        return;
      } else if (/^QUIT/i.test(text)) {
        socket.end("221 bye\r\n");
        return;
      }
      text = "";
      socket.write("250 ok\r\n");
    });
  };
  const server = createServer(talk);
  await new Promise<void>((resolve) =>
    server.listen(
      Number(process.env.APP_TEST_MAIL_PORT ?? 2526),
      "127.0.0.1",
      resolve,
    ),
  );
  return { letters, close: () => server.close() };
}
