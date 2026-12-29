"""Creates or updates every table the API owns. Run it before each new version:

    python -m api.prepare
"""

from api.rfq.db import migrate as migrate_procurement
from api.work.db import migrate as migrate_work


def main() -> None:
    migrate_work()  # Also creates the shared tables, so it goes first.
    migrate_procurement()
    print("The database is ready.")


if __name__ == "__main__":
    main()
