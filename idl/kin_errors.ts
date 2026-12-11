
export const KinErrorCode = {
  InvalidHeir: 6000,
  InvalidVerifiers: 6001,
  PeriodTooShort: 6002,
  FallbackTooShort: 6003,
  ZeroAmount: 6004,
  InsufficientFunds: 6005,
  NotOwner: 6006,
  NotHeir: 6007,
  NotVerifier: 6008,
  CheckInPeriodNotOver: 6009,
  NothingSaved: 6010,
  ClaimAlreadyPending: 6011,
  NoClaimPending: 6012,
  ClaimIdMismatch: 6013,
  AlreadyConfirmed: 6014,
  WaitingPeriodNotOver: 6015,
  NotEnoughConfirmations: 6016,
  Overflow: 6017
};

export type KinErrorName = keyof typeof KinErrorCode;
