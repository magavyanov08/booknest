import os
import sys

from sqlalchemy import select

from app.core.security import hash_password
from app.db import SessionFactory
from app.models import Profile, User
from app.repositories.users import UserRepository


def upsert_user(email: str, password: str, role: str, full_name: str) -> str:
    with SessionFactory() as session:
        users = UserRepository(session)
        user = session.scalar(select(User).where(User.email == email.lower()))
        if user is None:
            user = User(email=email.lower(), password_hash=hash_password(password), role=role)
            user.profile = Profile(full_name=full_name, ticket_number=users.next_ticket_number())
            session.add(user)
            action = "создан"
        else:
            user.password_hash = hash_password(password)
            user.role = role
            action = "обновлён"
        session.commit()
        return f"{email}: {role}, {action}"


def create_demo_users() -> None:
    print(
        upsert_user(
            os.environ["LIBRARIAN_EMAIL"], os.environ["LIBRARIAN_PASSWORD"], "librarian", "Проверяющий библиотекарь"
        )
    )
    print(upsert_user(os.environ["MEMBER_EMAIL"], os.environ["MEMBER_PASSWORD"], "member", "Проверяющий читатель"))


COMMANDS = {"create-demo-users": create_demo_users}

if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] not in COMMANDS:
        print(f"Использование: python -m app.cli {{{','.join(COMMANDS)}}}")
        sys.exit(2)
    COMMANDS[sys.argv[1]]()
