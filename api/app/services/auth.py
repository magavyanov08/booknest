from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import ConflictError, UnauthorizedError
from app.core.security import TokenError, create_token, decode_token, hash_password, verify_password
from app.models import Profile, User
from app.repositories.users import UserRepository
from app.schemas.auth import RegisterRequest, TokenPair

INVALID_CREDENTIALS = "Неверный e-mail или пароль"


def to_user_read(user: User) -> dict[str, object]:
    profile = user.profile
    return {
        "id": user.id,
        "email": user.email,
        "role": user.role,
        "full_name": profile.full_name if profile else "",
        "ticket_number": profile.ticket_number if profile else 0,
    }


class AuthService:
    def __init__(self, session: Session) -> None:
        self.session = session
        self.users = UserRepository(session)

    def register(self, payload: RegisterRequest) -> User:
        if self.users.by_email(payload.email) is not None:
            raise ConflictError("Пользователь с таким e-mail уже зарегистрирован")
        user = User(email=payload.email, password_hash=hash_password(payload.password), role="member")
        user.profile = Profile(full_name=payload.full_name, ticket_number=self.users.next_ticket_number())
        self.users.add(user)
        try:
            self.session.commit()
        except IntegrityError as error:
            self.session.rollback()
            raise ConflictError("Пользователь с таким e-mail уже зарегистрирован") from error
        return user

    def login(self, email: str, password: str) -> TokenPair:
        user = self.users.by_email(email.strip())
        if not verify_password(password, user.password_hash if user else None) or user is None or not user.is_active:
            raise UnauthorizedError(INVALID_CREDENTIALS)
        return self._tokens(user)

    def refresh(self, refresh_token: str) -> TokenPair:
        try:
            user_id, _ = decode_token(refresh_token, "refresh")
        except TokenError as error:
            raise UnauthorizedError("Сессия истекла, войдите снова") from error
        user = self.users.get(user_id)
        if user is None or not user.is_active:
            raise UnauthorizedError("Сессия истекла, войдите снова")
        return self._tokens(user)

    def user_from_access_token(self, token: str) -> User:
        try:
            user_id, _ = decode_token(token, "access")
        except TokenError as error:
            raise UnauthorizedError("Требуется вход") from error
        user = self.users.get(user_id)
        if user is None or not user.is_active:
            raise UnauthorizedError("Требуется вход")
        return user

    def _tokens(self, user: User) -> TokenPair:
        return TokenPair(
            access_token=create_token(user.id, user.role, "access"),
            refresh_token=create_token(user.id, user.role, "refresh"),
        )
