"""Kin API: a read-only FastAPI service over the kin program on Solana.

It holds no keys and signs nothing. Money actions are signed in the browser
and sent straight to the program, so they still work if this service is down.
"""

from __future__ import annotations

import asyncio
from contextlib import asynccontextmanager
from typing import Annotated

import httpx
from fastapi import Depends, FastAPI, HTTPException, Path, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response

from . import __version__
from .config import Settings, get_settings
from .ics import reminder_ics
from .idl import events_from_logs, program_errors
from .models import (
    Activity,
    ActivityEvent,
    ErrorCode,
    ErrorResponse,
    Health,
    PlanList,
    PlanStatus,
    ProgramInfo,
    TimerPreset,
    Timers,
)
from .plan import (
    HEIR_OFFSET,
    PLAN_SEED,
    PLAN_SIZE,
    REQUIRED_CONFIRMATIONS,
    VERIFIERS_OFFSET,
    InvalidPlanData,
    Plan,
    decode_plan,
    parse_pubkey,
    plan_address,
)
from .rpc import CLOCK_SYSVAR, RpcError, SolanaRpc, clock_unix_timestamp
from .status import build_status, build_summary

TAGS = [
    {"name": "service", "description": "Health and program constants."},
    {"name": "plans", "description": "Plan status, deadlines, reminders and history."},
]

DESCRIPTION = """
Read-only service for **Kin**, a Solana devnet program that passes saved SOL
to an heir if the owner goes quiet. *Silence starts a warning, not an
instant transfer.*

* Every time is a Unix timestamp in seconds, measured by the cluster clock
  (`now` in each response), so countdowns match what the program enforces.
* Amounts are in lamports (1 SOL = 1 000 000 000 lamports).
* Errors use `{"detail": "..."}` with 400 (bad address), 404 (no plan) or
  502 (the Solana RPC failed).

Kin is a testnet prototype. It is not a legal will.
"""


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    async with httpx.AsyncClient(timeout=settings.rpc_timeout) as client:
        app.state.rpc = SolanaRpc(settings.rpc_url, client)
        yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="Kin API",
        version=__version__,
        description=DESCRIPTION,
        openapi_tags=TAGS,
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_methods=["GET"],
        allow_headers=["*"],
    )

    @app.exception_handler(RpcError)
    async def rpc_error(_request: Request, exc: RpcError):
        return JSONResponse(status_code=502, content={"detail": f"Solana RPC error: {exc}"})

    _register_routes(app)
    return app


def get_rpc(request: Request) -> SolanaRpc:
    return request.app.state.rpc


Rpc = Annotated[SolanaRpc, Depends(get_rpc)]
Config = Annotated[Settings, Depends(get_settings)]
OwnerPath = Annotated[
    str,
    Path(
        description="The owner's wallet address (base58)",
        examples=["7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"],
    ),
]

ERRORS = {
    400: {"model": ErrorResponse, "description": "Not a valid Solana address"},
    404: {"model": ErrorResponse, "description": "This wallet has no Kin plan"},
    502: {"model": ErrorResponse, "description": "The Solana RPC failed"},
}


def _key(value: str, what: str = "address") -> str:
    try:
        return str(parse_pubkey(value))
    except ValueError:
        raise HTTPException(status_code=400, detail=f"'{value}' is not a valid Solana {what}.")


async def load_plan(rpc: SolanaRpc, settings: Settings, owner: str) -> tuple[Plan, str, int, int, int]:
    """Fetches the plan and the cluster clock in one RPC round trip."""
    owner = _key(owner, "wallet address")
    address = str(plan_address(owner, settings.program_id))
    account, clock = await rpc.get_multiple_accounts([address, CLOCK_SYSVAR])
    if account is None or account.owner != settings.program_id:
        raise HTTPException(status_code=404, detail="This wallet has no Kin plan.")
    try:
        plan = decode_plan(account.data)
    except InvalidPlanData:
        raise HTTPException(status_code=404, detail="This wallet has no Kin plan.")
    if clock is None:
        raise RpcError("Clock sysvar unavailable")
    rent = await rpc.get_minimum_balance_for_rent_exemption(len(account.data))
    return plan, address, account.lamports, rent, clock_unix_timestamp(clock)


async def cluster_now(rpc: SolanaRpc) -> int:
    [clock] = await rpc.get_multiple_accounts([CLOCK_SYSVAR])
    if clock is None:
        raise RpcError("Clock sysvar unavailable")
    return clock_unix_timestamp(clock)


def _register_routes(app: FastAPI) -> None:
    @app.get("/health", response_model=Health, tags=["service"], summary="Service is up")
    async def health(settings: Config) -> Health:
        """Reports that the service is up and which program ID it reads."""
        return Health(
            status="ok", program_id=settings.program_id, cluster=settings.cluster, version=__version__
        )

    @app.get("/program", response_model=ProgramInfo, tags=["service"], summary="Program constants")
    async def program(settings: Config) -> ProgramInfo:
        """Constants the web app needs: program ID, PDA seed, timer presets and
        every program error code with a message that can be shown to people."""
        return ProgramInfo(
            program_id=settings.program_id,
            cluster=settings.cluster,
            rpc_url=settings.rpc_url,
            plan_seed=PLAN_SEED.decode(),
            plan_account_size=PLAN_SIZE,
            required_confirmations=REQUIRED_CONFIRMATIONS,
            min_period_seconds=30,
            presets=[
                TimerPreset(
                    name="demo",
                    timers=Timers(check_in_period=60, grace_period=60, fallback_wait=180),
                ),
                TimerPreset(
                    name="real",
                    timers=Timers(
                        check_in_period=180 * 86_400,
                        grace_period=30 * 86_400,
                        fallback_wait=365 * 86_400,
                    ),
                ),
            ],
            errors=[ErrorCode(**e) for e in program_errors()],
        )

    @app.get(
        "/plans",
        response_model=PlanList,
        tags=["plans"],
        summary="Find plans by heir or verifier",
        responses={400: ERRORS[400], 502: ERRORS[502]},
    )
    async def find_plans(
        rpc: Rpc,
        settings: Config,
        heir: Annotated[str | None, Query(description="Plans naming this wallet as heir")] = None,
        verifier: Annotated[
            str | None, Query(description="Plans naming this wallet as a verifier")
        ] = None,
    ) -> PlanList:
        """Lists the plans where a wallet is the heir or a verifier, so a family
        card or verifier link can find its plan from the wallet alone.
        Give exactly one of `heir` or `verifier`."""
        if (heir is None) == (verifier is None):
            raise HTTPException(status_code=400, detail="Give exactly one of 'heir' or 'verifier'.")
        if heir is not None:
            queries = [[(HEIR_OFFSET, _key(heir))]]
        else:
            key = _key(verifier or "")
            queries = [[(VERIFIERS_OFFSET + 32 * i, key)] for i in range(3)]
        results = await asyncio.gather(
            *(rpc.get_program_accounts(settings.program_id, PLAN_SIZE, q) for q in queries)
        )
        now = await cluster_now(rpc)
        seen: dict[str, object] = {}
        for address, info in (item for result in results for item in result):
            if address in seen:
                continue
            try:
                plan = decode_plan(info.data)
            except InvalidPlanData:
                continue
            rent = await rpc.get_minimum_balance_for_rent_exemption(len(info.data))
            seen[address] = build_summary(plan, address, info.lamports, rent, now)
        return PlanList(plans=list(seen.values()))  # type: ignore[arg-type]

    @app.get(
        "/plans/{owner}",
        response_model=PlanStatus,
        tags=["plans"],
        summary="Plan status and deadlines",
        responses=ERRORS,
    )
    async def plan_status(owner: OwnerPath, rpc: Rpc, settings: Config) -> PlanStatus:
        """Status, balance, deadlines and who can act next, for the plan owned
        by `owner`. Answers: who gets the money, and what happens next, by when."""
        plan, address, lamports, rent, now = await load_plan(rpc, settings, owner)
        return build_status(
            plan=plan,
            plan_address=address,
            program_id=settings.program_id,
            lamports=lamports,
            rent_reserve=rent,
            now=now,
            cluster=settings.cluster,
        )

    @app.get(
        "/plans/{owner}/reminder.ics",
        tags=["plans"],
        summary="Calendar reminder",
        response_class=Response,
        responses={
            200: {"content": {"text/calendar": {}}, "description": "An iCalendar file"},
            **ERRORS,
        },
    )
    async def reminder(
        owner: OwnerPath,
        rpc: Rpc,
        settings: Config,
        lead: Annotated[
            int | None,
            Query(
                ge=0,
                description="Seconds before the deadline to start the reminder. "
                "Default: a sixth of the check-in period, at most 7 days.",
            ),
        ] = None,
    ) -> Response:
        """A calendar event that ends at the check-in deadline, with an alarm,
        so the owner remembers to check in. Download it again after each check-in."""
        plan, address, _lamports, _rent, now = await load_plan(rpc, settings, owner)
        body = reminder_ics(
            plan=plan, plan_address=address, web_url=settings.web_url, now=now, lead_seconds=lead
        )
        return Response(
            content=body,
            media_type="text/calendar; charset=utf-8",
            headers={"Content-Disposition": 'attachment; filename="kin-check-in.ics"'},
        )

    @app.get(
        "/plans/{owner}/activity",
        response_model=Activity,
        tags=["plans"],
        summary="Activity history",
        responses={400: ERRORS[400], 502: ERRORS[502]},
    )
    async def activity(
        owner: OwnerPath,
        rpc: Rpc,
        settings: Config,
        limit: Annotated[int, Query(ge=1, le=50, description="Transactions to scan")] = 20,
    ) -> Activity:
        """Program events from the plan's recent transactions, newest first
        (also within a transaction).
        Works after a plan is closed or claimed too, since history stays onchain."""
        address = str(plan_address(_key(owner, "wallet address"), settings.program_id))
        signatures = await rpc.get_signatures_for_address(address, limit)
        signatures = [s for s in signatures if s.get("err") is None]
        semaphore = asyncio.Semaphore(5)

        async def fetch(sig: str):
            async with semaphore:
                return await rpc.get_transaction(sig)

        transactions = await asyncio.gather(*(fetch(s["signature"]) for s in signatures))
        events = []
        for sig, tx in zip(signatures, transactions):
            if not tx or not tx.get("meta"):
                continue
            logs = tx["meta"].get("logMessages") or []
            for name, data in reversed(events_from_logs(logs, settings.program_id)):
                events.append(
                    ActivityEvent(
                        signature=sig["signature"],
                        slot=tx.get("slot", sig.get("slot", 0)),
                        block_time=tx.get("blockTime", sig.get("blockTime")),
                        event=name,
                        data=data,
                    )
                )
        return Activity(plan_address=address, events=events)


app = create_app()
