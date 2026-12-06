from enum import Enum


class InstanceStatus(str, Enum):
    PENDING = "PENDING"
    PROVISIONING = "PROVISIONING"
    RUNNING = "RUNNING"
    STOPPING = "STOPPING"
    STOPPED = "STOPPED"
    STARTING = "STARTING"
    TERMINATING = "TERMINATING"
    TERMINATED = "TERMINATED"
    FAILED = "FAILED"


class JobOperation(str, Enum):
    PROVISION = "PROVISION"
    START = "START"
    STOP = "STOP"
    RESTART = "RESTART"
    TERMINATE = "TERMINATE"


class JobStatus(str, Enum):
    QUEUED = "QUEUED"
    RUNNING = "RUNNING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"


class UserRole(str, Enum):
    USER = "user"
    ADMIN = "admin"
