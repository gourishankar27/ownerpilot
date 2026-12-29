"""Helpers for the pricing, quotes and payments tests."""

from conftest import authorization

PROFILE = {
    "trade": "mech",
    "tradeLabel": "",
    "hourlyCents": 5000,
    "businessName": "Rosa's Garage",
    "email": "rosa@example.test",
    "phone": "555-0100",
    "timeZone": "America/Chicago",
}
JOB = {
    "title": "Brakes",
    "customerName": "Sam",
    "costs": [{"label": "Parts", "cents": 16500}, {"label": "Travel", "cents": 1800}],
    "minutes": 180,
    "hourlyCents": 6000,
    "priceCents": 40000,
    "isSample": False,
}
PRODUCT = {
    "name": "Candle",
    "costs": [{"label": "Making", "cents": 550}],
    "minutes": 12,
    "hourlyCents": 3000,
    "marketplace": "etsy",
    "feeBps": 950,
    "feeFixedCents": 45,
    "priceCents": 2799,
    "isSample": False,
}


class Person:
    """One signed-in account calling the work API."""

    def __init__(self, client, user):
        self.client = client
        self.user = user

    def send(self, method, path, body=None):
        full = f"/api/work{path}"
        headers = authorization(method, full.split("?")[0], None, self.user)
        return self.client.request(method, full, json=body, headers=headers)

    def ok(self, method, path, body=None):
        response = self.send(method, path, body)
        assert response.status_code == 200, (path, response.text)
        return response.json()

    def get(self, path):
        return self.ok("GET", path)

    def post(self, path, body=None):
        return self.ok("POST", path, body)

    def delete(self, path):
        return self.ok("DELETE", path)
