"""Stands in for the AI service, answering at the network level.

The real client library still builds and reads every message, so a request the library
would refuse fails here too.
"""

import json

import anthropic
import httpx2


class FakeAI:
    def __init__(self):
        self.requests = []
        self.reply = {}
        self.stop_reason = "end_turn"
        self.status = 200
        self.before = None

    def says(self, **reply):
        self.reply = reply

    def handle(self, request):
        self.requests.append(json.loads(request.content))
        if self.before:
            self.before()
        if self.status != 200:
            error = {"type": "error", "error": {"type": "api_error", "message": "x"}}
            return httpx2.Response(self.status, json=error)
        text = self.reply if isinstance(self.reply, str) else json.dumps(self.reply)
        return httpx2.Response(
            200,
            json={
                "id": "msg_1",
                "type": "message",
                "role": "assistant",
                "model": "claude-haiku-5-5",
                "content": [
                    {"type": "thinking", "thinking": "", "signature": "s"},
                    {"type": "text", "text": text},
                ],
                "stop_reason": self.stop_reason,
                "stop_sequence": None,
                "usage": {"input_tokens": 1200, "output_tokens": 80},
            },
        )

    def client(self, key):
        return anthropic.Anthropic(
            api_key=key,
            max_retries=0,
            http_client=httpx2.Client(transport=httpx2.MockTransport(self.handle)),
        )

    @property
    def message(self):
        return self.requests[-1]["messages"][0]["content"]
