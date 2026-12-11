"""Service settings, read from environment variables prefixed with ``KIN_``."""

from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

from .idl import load_idl

# The program the bundled IDL was built for.
DEFAULT_PROGRAM_ID: str = load_idl()["address"]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="KIN_", env_file=".env", extra="ignore")

    rpc_url: str = Field("https://api.devnet.solana.com", description="Solana JSON-RPC endpoint")
    program_id: str = Field(DEFAULT_PROGRAM_ID, description="Deployed kin program ID")
    cluster: str = Field("devnet", description="Cluster name used in explorer links")
    web_url: str = Field("http://localhost:3000", description="Web app base URL, used in reminders")
    cors_origins: list[str] = Field(default_factory=lambda: ["*"])
    rpc_timeout: float = Field(10.0, description="Seconds before an RPC call times out")


@lru_cache
def get_settings() -> Settings:
    return Settings()
