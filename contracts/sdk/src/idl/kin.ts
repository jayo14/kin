/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/kin.json`.
 */
export type Kin = {
  "address": "DL58Scv5cihNwNV5CM9UqRVEoTpokPkZ1pEBM9NTHBPd",
  "metadata": {
    "name": "kin",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Kin: save devnet SOL that passes to your heir if you go quiet"
  },
  "instructions": [
    {
      "name": "checkIn",
      "docs": [
        "Resets the check-in timer and cancels any pending claim."
      ],
      "discriminator": [
        209,
        253,
        4,
        217,
        250,
        241,
        207,
        50
      ],
      "accounts": [
        {
          "name": "owner",
          "signer": true,
          "relations": [
            "plan"
          ]
        },
        {
          "name": "plan",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "owner"
              }
            ]
          }
        }
      ],
      "args": []
    },
    {
      "name": "closePlan",
      "docs": [
        "Returns everything, rent included, to the owner and closes the plan."
      ],
      "discriminator": [
        45,
        137,
        184,
        220,
        162,
        253,
        161,
        8
      ],
      "accounts": [
        {
          "name": "owner",
          "writable": true,
          "signer": true,
          "relations": [
            "plan"
          ]
        },
        {
          "name": "plan",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "owner"
              }
            ]
          }
        }
      ],
      "args": []
    },
    {
      "name": "confirm",
      "docs": [
        "A verifier confirms the pending claim `claim_id`. Moves no money."
      ],
      "discriminator": [
        174,
        1,
        15,
        213,
        3,
        190,
        131,
        0
      ],
      "accounts": [
        {
          "name": "verifier",
          "signer": true
        },
        {
          "name": "plan",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "plan.owner",
                "account": "plan"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "claimId",
          "type": "u32"
        }
      ]
    },
    {
      "name": "createPlan",
      "docs": [
        "Creates the owner's plan. Sets `last_check_in` to now."
      ],
      "discriminator": [
        77,
        43,
        141,
        254,
        212,
        118,
        41,
        186
      ],
      "accounts": [
        {
          "name": "owner",
          "writable": true,
          "signer": true
        },
        {
          "name": "plan",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "owner"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "heir",
          "type": "pubkey"
        },
        {
          "name": "verifiers",
          "type": {
            "array": [
              "pubkey",
              3
            ]
          }
        },
        {
          "name": "checkInPeriod",
          "type": "i64"
        },
        {
          "name": "gracePeriod",
          "type": "i64"
        },
        {
          "name": "fallbackWait",
          "type": "i64"
        }
      ]
    },
    {
      "name": "deposit",
      "docs": [
        "Moves `amount` lamports from the owner into the plan. Counts as a check-in."
      ],
      "discriminator": [
        242,
        35,
        198,
        137,
        82,
        225,
        242,
        182
      ],
      "accounts": [
        {
          "name": "owner",
          "writable": true,
          "signer": true,
          "relations": [
            "plan"
          ]
        },
        {
          "name": "plan",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "owner"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "finalizeClaim",
      "docs": [
        "Completes the claim once the release rule is met: sends everything,",
        "rent included, to the heir and closes the plan."
      ],
      "discriminator": [
        86,
        162,
        202,
        241,
        136,
        125,
        52,
        149
      ],
      "accounts": [
        {
          "name": "heir",
          "writable": true,
          "signer": true,
          "relations": [
            "plan"
          ]
        },
        {
          "name": "plan",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "plan.owner",
                "account": "plan"
              }
            ]
          }
        }
      ],
      "args": []
    },
    {
      "name": "requestClaim",
      "docs": [
        "The heir asks for the money, which starts the waiting period.",
        "Needs the check-in period to have passed, money saved and no claim pending."
      ],
      "discriminator": [
        66,
        26,
        55,
        136,
        27,
        129,
        50,
        254
      ],
      "accounts": [
        {
          "name": "heir",
          "signer": true,
          "relations": [
            "plan"
          ]
        },
        {
          "name": "plan",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "plan.owner",
                "account": "plan"
              }
            ]
          }
        }
      ],
      "args": []
    },
    {
      "name": "updatePeople",
      "docs": [
        "Replaces the heir and verifiers. Cancels any pending claim and its",
        "confirmations. Counts as a check-in."
      ],
      "discriminator": [
        125,
        142,
        114,
        84,
        18,
        87,
        25,
        57
      ],
      "accounts": [
        {
          "name": "owner",
          "signer": true,
          "relations": [
            "plan"
          ]
        },
        {
          "name": "plan",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "owner"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "heir",
          "type": "pubkey"
        },
        {
          "name": "verifiers",
          "type": {
            "array": [
              "pubkey",
              3
            ]
          }
        }
      ]
    },
    {
      "name": "withdraw",
      "docs": [
        "Sends `amount` lamports back to the owner. Cannot touch the rent",
        "reserve. Counts as a check-in."
      ],
      "discriminator": [
        183,
        18,
        70,
        156,
        148,
        109,
        161,
        34
      ],
      "accounts": [
        {
          "name": "owner",
          "writable": true,
          "signer": true,
          "relations": [
            "plan"
          ]
        },
        {
          "name": "plan",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "owner"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    }
  ],
  "accounts": [
    {
      "name": "plan",
      "discriminator": [
        161,
        231,
        251,
        119,
        2,
        12,
        162,
        2
      ]
    }
  ],
  "events": [
    {
      "name": "checkedIn",
      "discriminator": [
        211,
        80,
        198,
        244,
        196,
        84,
        212,
        150
      ]
    },
    {
      "name": "claimCancelled",
      "discriminator": [
        219,
        39,
        67,
        208,
        89,
        48,
        164,
        167
      ]
    },
    {
      "name": "claimConfirmed",
      "discriminator": [
        181,
        118,
        248,
        31,
        71,
        24,
        212,
        168
      ]
    },
    {
      "name": "claimRequested",
      "discriminator": [
        204,
        141,
        47,
        39,
        51,
        65,
        169,
        32
      ]
    },
    {
      "name": "claimed",
      "discriminator": [
        217,
        192,
        123,
        72,
        108,
        150,
        248,
        33
      ]
    },
    {
      "name": "deposited",
      "discriminator": [
        111,
        141,
        26,
        45,
        161,
        35,
        100,
        57
      ]
    },
    {
      "name": "peopleUpdated",
      "discriminator": [
        220,
        88,
        5,
        39,
        58,
        111,
        230,
        186
      ]
    },
    {
      "name": "planClosed",
      "discriminator": [
        244,
        135,
        44,
        167,
        104,
        238,
        207,
        12
      ]
    },
    {
      "name": "planCreated",
      "discriminator": [
        215,
        11,
        135,
        121,
        208,
        119,
        149,
        149
      ]
    },
    {
      "name": "withdrawn",
      "discriminator": [
        20,
        89,
        223,
        198,
        194,
        124,
        219,
        13
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "invalidHeir",
      "msg": "The heir must be a real wallet and cannot be the owner."
    },
    {
      "code": 6001,
      "name": "invalidVerifiers",
      "msg": "Verifiers must be 3 different wallets (none the owner or heir), or all empty."
    },
    {
      "code": 6002,
      "name": "periodTooShort",
      "msg": "Check-in and waiting periods must each be at least 30 seconds."
    },
    {
      "code": 6003,
      "name": "fallbackTooShort",
      "msg": "The fallback wait must be longer than the waiting period."
    },
    {
      "code": 6004,
      "name": "zeroAmount",
      "msg": "The amount must be greater than zero."
    },
    {
      "code": 6005,
      "name": "insufficientFunds",
      "msg": "That would take the plan below its rent reserve."
    },
    {
      "code": 6006,
      "name": "notOwner",
      "msg": "Only the plan's owner can do this."
    },
    {
      "code": 6007,
      "name": "notHeir",
      "msg": "Only the plan's heir can do this."
    },
    {
      "code": 6008,
      "name": "notVerifier",
      "msg": "Only one of the plan's verifiers can do this."
    },
    {
      "code": 6009,
      "name": "checkInPeriodNotOver",
      "msg": "The owner has checked in recently; the check-in period has not passed yet."
    },
    {
      "code": 6010,
      "name": "nothingSaved",
      "msg": "There is no money saved in this plan."
    },
    {
      "code": 6011,
      "name": "claimAlreadyPending",
      "msg": "A claim is already pending."
    },
    {
      "code": 6012,
      "name": "noClaimPending",
      "msg": "There is no pending claim."
    },
    {
      "code": 6013,
      "name": "claimIdMismatch",
      "msg": "This claim was cancelled or replaced; refresh and try again."
    },
    {
      "code": 6014,
      "name": "alreadyConfirmed",
      "msg": "This verifier has already confirmed the claim."
    },
    {
      "code": 6015,
      "name": "waitingPeriodNotOver",
      "msg": "The waiting period after the claim request has not passed yet."
    },
    {
      "code": 6016,
      "name": "notEnoughConfirmations",
      "msg": "Two verifier confirmations are needed, or the heir must wait for the fallback period."
    },
    {
      "code": 6017,
      "name": "overflow",
      "msg": "A number overflowed."
    }
  ],
  "types": [
    {
      "name": "checkedIn",
      "docs": [
        "The owner checked in, resetting the timer."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "cancelledClaim",
            "type": "bool"
          },
          {
            "name": "nextDeadline",
            "type": "i64"
          },
          {
            "name": "timestamp",
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "claimCancelled",
      "docs": [
        "A pending claim was cancelled by an owner action."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "claimId",
            "type": "u32"
          },
          {
            "name": "timestamp",
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "claimConfirmed",
      "docs": [
        "A verifier confirmed the pending claim."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "verifier",
            "type": "pubkey"
          },
          {
            "name": "claimId",
            "type": "u32"
          },
          {
            "name": "confirmations",
            "type": "u8"
          },
          {
            "name": "timestamp",
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "claimRequested",
      "docs": [
        "The heir requested the money, starting the waiting period."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "heir",
            "type": "pubkey"
          },
          {
            "name": "claimId",
            "type": "u32"
          },
          {
            "name": "releaseAt",
            "type": "i64"
          },
          {
            "name": "fallbackAt",
            "type": "i64"
          },
          {
            "name": "timestamp",
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "claimed",
      "docs": [
        "The heir completed the claim and received everything."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "heir",
            "type": "pubkey"
          },
          {
            "name": "claimId",
            "type": "u32"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "timestamp",
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "deposited",
      "docs": [
        "SOL was saved into a plan. Counts as a check-in."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "balance",
            "type": "u64"
          },
          {
            "name": "cancelledClaim",
            "type": "bool"
          },
          {
            "name": "timestamp",
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "peopleUpdated",
      "docs": [
        "The heir and verifiers were replaced. Counts as a check-in."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "heir",
            "type": "pubkey"
          },
          {
            "name": "verifiers",
            "type": {
              "array": [
                "pubkey",
                3
              ]
            }
          },
          {
            "name": "cancelledClaim",
            "type": "bool"
          },
          {
            "name": "timestamp",
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "plan",
      "docs": [
        "One plan per owner. The account itself holds the saved SOL.",
        "",
        "A verifier slot equal to `Pubkey::default()` means \"none\"."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "heir",
            "type": "pubkey"
          },
          {
            "name": "verifiers",
            "docs": [
              "All default = no verifiers."
            ],
            "type": {
              "array": [
                "pubkey",
                3
              ]
            }
          },
          {
            "name": "checkInPeriod",
            "type": "i64"
          },
          {
            "name": "gracePeriod",
            "type": "i64"
          },
          {
            "name": "fallbackWait",
            "type": "i64"
          },
          {
            "name": "lastCheckIn",
            "type": "i64"
          },
          {
            "name": "claimRequestedAt",
            "docs": [
              "0 = no claim."
            ],
            "type": "i64"
          },
          {
            "name": "claimId",
            "docs": [
              "Increases on every request and cancel."
            ],
            "type": "u32"
          },
          {
            "name": "confirmed",
            "type": {
              "array": [
                "bool",
                3
              ]
            }
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "planClosed",
      "docs": [
        "The owner closed the plan and took everything back."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "timestamp",
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "planCreated",
      "docs": [
        "A plan was created."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "plan",
            "type": "pubkey"
          },
          {
            "name": "heir",
            "type": "pubkey"
          },
          {
            "name": "verifiers",
            "type": {
              "array": [
                "pubkey",
                3
              ]
            }
          },
          {
            "name": "checkInPeriod",
            "type": "i64"
          },
          {
            "name": "gracePeriod",
            "type": "i64"
          },
          {
            "name": "fallbackWait",
            "type": "i64"
          },
          {
            "name": "timestamp",
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "withdrawn",
      "docs": [
        "SOL was taken back out of a plan. Counts as a check-in."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "balance",
            "type": "u64"
          },
          {
            "name": "cancelledClaim",
            "type": "bool"
          },
          {
            "name": "timestamp",
            "type": "i64"
          }
        ]
      }
    }
  ]
};
