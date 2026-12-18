
import json
from urllib.request import urlopen

from jose import jwt, JWTError
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.core.config import settings

security = HTTPBearer()

JWKS_URL = f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1/.well-known/jwks.json"


def verify_supabase_token(token: str) -> dict:
    try:
        with urlopen(JWKS_URL, timeout=10) as response:
            jwks = json.loads(response.read().decode("utf-8"))

        header = jwt.get_unverified_header(token)
        kid = header.get("kid")

        signing_jwk = next(
            (key for key in jwks.get("keys", []) if key.get("kid") == kid),
            None,
        )

        if not signing_jwk:
            raise JWTError("Signing key not found")

        payload = jwt.decode(
            token,
            signing_jwk,
            algorithms=["ES256"],
            options={"verify_aud": False},
        )

        return payload

    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> dict:
    return verify_supabase_token(credentials.credentials)
