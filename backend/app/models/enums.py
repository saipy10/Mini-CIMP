from enum import StrEnum


class InstanceStatus(StrEnum):
    PENDING = "PENDING"
    PROVISIONING = "PROVISIONING"
    RUNNING = "RUNNING"
    STOPPING = "STOPPING"
    STOPPED = "STOPPED"
    STARTING = "STARTING"
    TERMINATING = "TERMINATING"
    TERMINATED = "TERMINATED"
    FAILED = "FAILED"


class JobOperation(StrEnum):
    PROVISION = "PROVISION"
    START = "START"
    STOP = "STOP"
    RESTART = "RESTART"
    TERMINATE = "TERMINATE"


class JobStatus(StrEnum):
    QUEUED = "QUEUED"
    RUNNING = "RUNNING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"


class UserRole(StrEnum):
    USER = "user"
    ADMIN = "admin"
