//! Kin: save devnet SOL in a plan that passes it to someone you choose if
//! you go quiet. Silence starts a warning, not an instant transfer.
//!
//! See `docs/PROGRAM.md` for the full rule, accounts and error codes.
#![allow(unexpected_cfgs)]

use anchor_lang::prelude::*;
use anchor_lang::system_program;

pub mod errors;
pub mod events;
pub mod state;

use errors::KinError;
use events::*;
use state::*;

declare_id!("DL58Scv5cihNwNV5CM9UqRVEoTpokPkZ1pEBM9NTHBPd");

#[program]
pub mod kin {
    use super::*;

    /// Creates the owner's plan. Sets `last_check_in` to now.
    pub fn create_plan(
        ctx: Context<CreatePlan>,
        heir: Pubkey,
        verifiers: [Pubkey; 3],
        check_in_period: i64,
        grace_period: i64,
        fallback_wait: i64,
    ) -> Result<()> {
        let owner = ctx.accounts.owner.key();
        validate_people(&owner, &heir, &verifiers)?;
        validate_timers(check_in_period, grace_period, fallback_wait)?;
        let now = Clock::get()?.unix_timestamp;

        let plan = &mut ctx.accounts.plan;
        plan.set_inner(Plan {
            owner,
            heir,
            verifiers,
            check_in_period,
            grace_period,
            fallback_wait,
            last_check_in: now,
            claim_requested_at: 0,
            claim_id: 0,
            confirmed: [false; 3],
            bump: ctx.bumps.plan,
        });

        emit!(PlanCreated {
            owner,
            plan: plan.key(),
            heir,
            verifiers,
            check_in_period,
            grace_period,
            fallback_wait,
            timestamp: now,
        });
        Ok(())
    }

    /// Moves `amount` lamports from the owner into the plan. Counts as a check-in.
    pub fn deposit(ctx: Context<OwnerTransfer>, amount: u64) -> Result<()> {
        require!(amount > 0, KinError::ZeroAmount);
        system_program::transfer(
            CpiContext::new(
                ctx.accounts.system_program.key(),
                system_program::Transfer {
                    from: ctx.accounts.owner.to_account_info(),
                    to: ctx.accounts.plan.to_account_info(),
                },
            ),
            amount,
        )?;
        let now = Clock::get()?.unix_timestamp;
        let owner = ctx.accounts.owner.key();
        let cancelled = owner_action(&mut ctx.accounts.plan, owner, now)?;
        emit!(Deposited {
            owner,
            amount,
            balance: saved_lamports(&ctx.accounts.plan.to_account_info())?,
            cancelled_claim: cancelled,
            timestamp: now,
        });
        Ok(())
    }

    /// Sends `amount` lamports back to the owner. Cannot touch the rent
    /// reserve. Counts as a check-in.
    pub fn withdraw(ctx: Context<OwnerTransfer>, amount: u64) -> Result<()> {
        require!(amount > 0, KinError::ZeroAmount);
        let plan_info = ctx.accounts.plan.to_account_info();
        require!(
            amount <= saved_lamports(&plan_info)?,
            KinError::InsufficientFunds
        );
        plan_info.sub_lamports(amount)?;
        ctx.accounts.owner.add_lamports(amount)?;

        let now = Clock::get()?.unix_timestamp;
        let owner = ctx.accounts.owner.key();
        let cancelled = owner_action(&mut ctx.accounts.plan, owner, now)?;
        emit!(Withdrawn {
            owner,
            amount,
            balance: saved_lamports(&plan_info)?,
            cancelled_claim: cancelled,
            timestamp: now,
        });
        Ok(())
    }

    /// Resets the check-in timer and cancels any pending claim.
    pub fn check_in(ctx: Context<OwnerOnly>) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let owner = ctx.accounts.owner.key();
        let cancelled = owner_action(&mut ctx.accounts.plan, owner, now)?;
        emit!(CheckedIn {
            owner,
            cancelled_claim: cancelled,
            next_deadline: ctx.accounts.plan.claim_opens_at()?,
            timestamp: now,
        });
        Ok(())
    }

    /// Replaces the heir and verifiers. Cancels any pending claim and its
    /// confirmations. Counts as a check-in.
    pub fn update_people(
        ctx: Context<OwnerOnly>,
        heir: Pubkey,
        verifiers: [Pubkey; 3],
    ) -> Result<()> {
        let owner = ctx.accounts.owner.key();
        validate_people(&owner, &heir, &verifiers)?;
        let now = Clock::get()?.unix_timestamp;
        let cancelled = owner_action(&mut ctx.accounts.plan, owner, now)?;
        let plan = &mut ctx.accounts.plan;
        plan.heir = heir;
        plan.verifiers = verifiers;
        plan.confirmed = [false; 3];
        emit!(PeopleUpdated {
            owner,
            heir,
            verifiers,
            cancelled_claim: cancelled,
            timestamp: now,
        });
        Ok(())
    }

    /// Returns everything, rent included, to the owner and closes the plan.
    pub fn close_plan(ctx: Context<ClosePlan>) -> Result<()> {
        emit!(PlanClosed {
            owner: ctx.accounts.owner.key(),
            amount: ctx.accounts.plan.to_account_info().lamports(),
            timestamp: Clock::get()?.unix_timestamp,
        });
        Ok(())
    }

    /// The heir asks for the money, which starts the waiting period.
    /// Needs the check-in period to have passed, money saved and no claim pending.
    pub fn request_claim(ctx: Context<RequestClaim>) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let saved = saved_lamports(&ctx.accounts.plan.to_account_info())?;
        let plan = &mut ctx.accounts.plan;
        plan.check_can_request(now, saved)?;

        plan.claim_requested_at = now;
        plan.claim_id = plan.claim_id.checked_add(1).ok_or(KinError::Overflow)?;
        plan.confirmed = [false; 3];

        emit!(ClaimRequested {
            owner: plan.owner,
            heir: plan.heir,
            claim_id: plan.claim_id,
            release_at: plan.release_at()?,
            fallback_at: plan.fallback_at()?,
            timestamp: now,
        });
        Ok(())
    }

    /// A verifier confirms the pending claim `claim_id`. Moves no money.
    pub fn confirm(ctx: Context<Confirm>, claim_id: u32) -> Result<()> {
        let plan = &mut ctx.accounts.plan;
        let verifier = ctx.accounts.verifier.key();
        let index = plan
            .verifier_index(&verifier)
            .ok_or(KinError::NotVerifier)?;
        require!(plan.claim_pending(), KinError::NoClaimPending);
        require!(plan.claim_id == claim_id, KinError::ClaimIdMismatch);
        require!(!plan.confirmed[index], KinError::AlreadyConfirmed);

        plan.confirmed[index] = true;
        emit!(ClaimConfirmed {
            owner: plan.owner,
            verifier,
            claim_id,
            confirmations: plan.confirmations(),
            timestamp: Clock::get()?.unix_timestamp,
        });
        Ok(())
    }

    /// Completes the claim once the release rule is met: sends everything,
    /// rent included, to the heir and closes the plan.
    pub fn finalize_claim(ctx: Context<FinalizeClaim>) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let plan = &ctx.accounts.plan;
        plan.check_can_release(now)?;
        emit!(Claimed {
            owner: plan.owner,
            heir: plan.heir,
            claim_id: plan.claim_id,
            amount: plan.to_account_info().lamports(),
            timestamp: now,
        });
        Ok(())
    }
}

/// Any owner action resets the timer and cancels a pending claim.
fn owner_action(plan: &mut Account<Plan>, owner: Pubkey, now: i64) -> Result<bool> {
    let cancelled = plan.record_owner_action(now)?;
    if let Some(claim_id) = cancelled {
        emit!(ClaimCancelled {
            owner,
            claim_id,
            timestamp: now,
        });
    }
    Ok(cancelled.is_some())
}

/// Lamports above the rent reserve: what the plan actually saves.
fn saved_lamports(info: &AccountInfo) -> Result<u64> {
    let reserve = Rent::get()?.minimum_balance(info.data_len());
    Ok(info.lamports().saturating_sub(reserve))
}

#[derive(Accounts)]
pub struct CreatePlan<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    #[account(
        init,
        payer = owner,
        space = 8 + Plan::INIT_SPACE,
        seeds = [PLAN_SEED, owner.key().as_ref()],
        bump,
    )]
    pub plan: Account<'info, Plan>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct OwnerTransfer<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    #[account(
        mut,
        seeds = [PLAN_SEED, owner.key().as_ref()],
        bump = plan.bump,
        has_one = owner @ KinError::NotOwner,
    )]
    pub plan: Account<'info, Plan>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct OwnerOnly<'info> {
    pub owner: Signer<'info>,
    #[account(
        mut,
        seeds = [PLAN_SEED, owner.key().as_ref()],
        bump = plan.bump,
        has_one = owner @ KinError::NotOwner,
    )]
    pub plan: Account<'info, Plan>,
}

#[derive(Accounts)]
pub struct ClosePlan<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    #[account(
        mut,
        close = owner,
        seeds = [PLAN_SEED, owner.key().as_ref()],
        bump = plan.bump,
        has_one = owner @ KinError::NotOwner,
    )]
    pub plan: Account<'info, Plan>,
}

#[derive(Accounts)]
pub struct RequestClaim<'info> {
    pub heir: Signer<'info>,
    #[account(
        mut,
        seeds = [PLAN_SEED, plan.owner.as_ref()],
        bump = plan.bump,
        has_one = heir @ KinError::NotHeir,
    )]
    pub plan: Account<'info, Plan>,
}

#[derive(Accounts)]
pub struct Confirm<'info> {
    pub verifier: Signer<'info>,
    #[account(
        mut,
        seeds = [PLAN_SEED, plan.owner.as_ref()],
        bump = plan.bump,
    )]
    pub plan: Account<'info, Plan>,
}

#[derive(Accounts)]
pub struct FinalizeClaim<'info> {
    #[account(mut)]
    pub heir: Signer<'info>,
    #[account(
        mut,
        close = heir,
        seeds = [PLAN_SEED, plan.owner.as_ref()],
        bump = plan.bump,
        has_one = heir @ KinError::NotHeir,
    )]
    pub plan: Account<'info, Plan>,
}
