# Mini CIMP Instance Lifecycle Design

## States
- `PENDING` — Initial state upon creation
- `PROVISIONING` — Worker is allocating resources via provider
- `RUNNING` — Instance is active
- `STOPPING` — Worker is stopping the instance
- `STOPPED` — Instance is halted
- `STARTING` — Worker is starting a stopped instance
- `TERMINATING` — Worker is deleting the instance
- `TERMINATED` — Instance is permanently deleted
- `FAILED` — Provisioning or lifecycle operation failed unrecoverably

## Allowed Transitions
- `PENDING` -> `PROVISIONING`, `TERMINATING`, `FAILED`
- `PROVISIONING` -> `RUNNING`, `FAILED`
- `RUNNING` -> `STOPPING`, `TERMINATING`, `FAILED`
- `STOPPING` -> `STOPPED`, `FAILED`
- `STOPPED` -> `STARTING`, `TERMINATING`
- `STARTING` -> `RUNNING`, `FAILED`
- `TERMINATING` -> `TERMINATED`, `FAILED`
- `FAILED` -> `TERMINATING`

## Enforcement
1. All transitions are validated by `InstanceStateMachine.validate_transition(current, target)` in the domain/service layer.
2. Invalid transitions raise `InvalidStateTransitionError` (mapped to HTTP `409 Conflict`).
3. Optimistic locking (`version` column) prevents concurrent conflicting transitions.
