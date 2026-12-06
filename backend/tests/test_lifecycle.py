import pytest

from app.core.lifecycle import InstanceStateMachine, InvalidStateTransitionError
from app.models.enums import InstanceStatus


def test_valid_provisioning_flow() -> None:
    InstanceStateMachine.validate_transition(InstanceStatus.PENDING, InstanceStatus.PROVISIONING)
    InstanceStateMachine.validate_transition(InstanceStatus.PROVISIONING, InstanceStatus.RUNNING)
    InstanceStateMachine.validate_transition(InstanceStatus.RUNNING, InstanceStatus.STOPPING)
    InstanceStateMachine.validate_transition(InstanceStatus.STOPPING, InstanceStatus.STOPPED)
    InstanceStateMachine.validate_transition(InstanceStatus.STOPPED, InstanceStatus.STARTING)
    InstanceStateMachine.validate_transition(InstanceStatus.STARTING, InstanceStatus.RUNNING)
    InstanceStateMachine.validate_transition(InstanceStatus.RUNNING, InstanceStatus.TERMINATING)
    InstanceStateMachine.validate_transition(InstanceStatus.TERMINATING, InstanceStatus.TERMINATED)


@pytest.mark.parametrize(
    ("current", "target"),
    [
        (InstanceStatus.PENDING, InstanceStatus.RUNNING),
        (InstanceStatus.STOPPED, InstanceStatus.RUNNING),
        (InstanceStatus.RUNNING, InstanceStatus.STARTING),
        (InstanceStatus.TERMINATED, InstanceStatus.RUNNING),
        (InstanceStatus.TERMINATED, InstanceStatus.PENDING),
    ],
)
def test_invalid_transitions_raise(current: InstanceStatus, target: InstanceStatus) -> None:
    with pytest.raises(InvalidStateTransitionError):
        InstanceStateMachine.validate_transition(current, target)
