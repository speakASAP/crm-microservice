# Validation Debt Ledger

## purpose

Record known validation failures that are not caused by the current bootstrap or implementation task.

## rules

- Validation debt does not excuse current-task failures.
- Promote a debt item to blocker when it affects the active task.
- Never include secrets or PII.

## entries

| ID | Date | Failure summary | Scope | Owner | Blocks current task? | Unblock condition | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| VD-001 | 2026-12-25 | No active validation debt; runtime implementation remains pending | repo-wide | project owner | no | Complete implementation and validation sessions | This planning bootstrap |

## update format

Record command, result, matched ledger entry, current-task impact and next action.
