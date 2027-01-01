"""Keep the entire Windows dev stack, including Uvicorn reloads, in one job."""
import ctypes
from ctypes import wintypes
import os
import signal
import subprocess
import sys


class BasicLimits(ctypes.Structure):
    _fields_ = [
        ("process_time", ctypes.c_longlong), ("job_time", ctypes.c_longlong),
        ("flags", wintypes.DWORD), ("min_working_set", ctypes.c_size_t),
        ("max_working_set", ctypes.c_size_t), ("active_limit", wintypes.DWORD),
        ("affinity", ctypes.c_size_t), ("priority", wintypes.DWORD),
        ("scheduling", wintypes.DWORD),
    ]


class ExtendedLimits(ctypes.Structure):
    _fields_ = [
        ("basic", BasicLimits), ("io_counters", ctypes.c_ulonglong * 6),
        ("memory_limits_and_peaks", ctypes.c_size_t * 4),
    ]


def own_process_tree():
    kernel = ctypes.WinDLL("kernel32", use_last_error=True)
    kernel.CreateJobObjectW.argtypes = (ctypes.c_void_p, wintypes.LPCWSTR)
    kernel.CreateJobObjectW.restype = wintypes.HANDLE
    kernel.SetInformationJobObject.argtypes = (
        wintypes.HANDLE, ctypes.c_int, ctypes.c_void_p, wintypes.DWORD,
    )
    kernel.AssignProcessToJobObject.argtypes = (wintypes.HANDLE, wintypes.HANDLE)
    kernel.GetCurrentProcess.restype = wintypes.HANDLE

    # Only this supervisor owns the non-inheritable handle. Windows closes it
    # on process exit, even if the console disappears before cleanup can run.
    job = kernel.CreateJobObjectW(None, None)
    limits = ExtendedLimits()
    limits.basic.flags = 0x2000  # JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
    if not job or not kernel.SetInformationJobObject(
        job, 9, ctypes.byref(limits), ctypes.sizeof(limits)  # JobObjectExtendedLimitInformation
    ) or not kernel.AssignProcessToJobObject(job, kernel.GetCurrentProcess()):
        raise ctypes.WinError(ctypes.get_last_error())


def supervise(command):
    own_process_tree()
    # A launcher can pass down the Windows "ignore Ctrl+C" attribute.
    # Restore console events for this process without changing the parent shell.
    kernel = ctypes.WinDLL("kernel32", use_last_error=True)
    if kernel.GetConsoleCP() and not kernel.SetConsoleCtrlHandler(None, False):
        raise ctypes.WinError(ctypes.get_last_error())
    signal.signal(signal.SIGINT, signal.default_int_handler)
    child = subprocess.Popen(command)
    try:
        # A blocking WaitForSingleObject on Windows can defer Python's SIGINT.
        while True:
            try:
                return child.wait(timeout=0.2)
            except subprocess.TimeoutExpired:
                continue
    except KeyboardInterrupt:
        # The console delivers Ctrl+C to the children too. Bound the wait in
        # case a reloader, shell or an inherited pipe is still alive.
        print("[dev] Stopping this dev session...", flush=True)
        try:
            child.wait(timeout=3)
        except (subprocess.TimeoutExpired, KeyboardInterrupt):
            pass
        return 0


if __name__ == "__main__":
    sys.exit(supervise([os.environ.get("npm_node_execpath") or "node", "scripts/dev-local.mjs"]))
