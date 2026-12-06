from app.models.enums import InstanceStatus


class InvalidStateTransitionError(ValueError):
    """Raised when an instance lifecycle transition is not permitted."""

    def __init__(self, current: InstanceStatus, target: InstanceStatus) -> None:
        self.current = current
        self.target = target
        super().__init__(f"Invalid state transition from {current.value} to {target.value}")


ALLOWED_TRANSITIONS: dict[InstanceStatus, set[InstanceStatus]] = {
    InstanceStatus.PENDING: {
        InstanceStatus.PROVISIONING,
        InstanceStatus.TERMINATING,
        InstanceStatus.FAILED,
    },
    InstanceStatus.PROVISIONING: {
        InstanceStatus.RUNNING,
        InstanceStatus.FAILED,
    },
    InstanceStatus.RUNNING: {
        InstanceStatus.STOPPING,
        InstanceStatus.TERMINATING,
        InstanceStatus.FAILED,
    },
    InstanceStatus.STOPPING: {
        InstanceStatus.STOPPED,
        InstanceStatus.FAILED,
    },
    InstanceStatus.STOPPED: {
        InstanceStatus.STARTING,
        InstanceStatus.TERMINATING,
    },
    InstanceStatus.STARTING: {
        InstanceStatus.RUNNING,
        InstanceStatus.FAILED,
    },
    InstanceStatus.TERMINATING: {
        InstanceStatus.TERMINATED,
        InstanceStatus.FAILED,
    },
    InstanceStatus.FAILED: {
        InstanceStatus.TERMINATING,
    },
    InstanceStatus.TERMINATED: set(),
}


class InstanceStateMachine:
    """Enforces controlled instance lifecycle transitions."""

    @staticmethod
    def can_transition(current: InstanceStatus, target: InstanceStatus) -> bool:
        return target in ALLOWED_TRANSITIONS.get(current, set())

    @staticmethod
    def validate_transition(current: InstanceStatus, target: InstanceStatus) -> None:
        if not InstanceStateMachine.can_transition(current, target):
            raise InvalidStateTransitionError(current, target)
