"""Synthetic proposal process. Install the filter before reading any proposal."""
import ctypes as c
import errno
import os
import sys

lib = c.CDLL("libseccomp.so.2")
lib.seccomp_init.restype = c.c_void_p
lib.seccomp_syscall_resolve_name.argtypes = [c.c_char_p]
ctx = c.c_void_p(lib.seccomp_init(0x00050000 | errno.EPERM))
if not ctx.value:
    raise RuntimeError("seccomp_init")
for name in b"read write exit exit_group brk mmap munmap mremap futex".split():
    number = lib.seccomp_syscall_resolve_name(name)
    if number < 0 or lib.seccomp_rule_add(ctx, 0x7fff0000, number, 0):
        raise RuntimeError(name)
if lib.seccomp_load(ctx):
    raise RuntimeError("isolation unavailable")

# No inherited resource descriptors. Even knowing the path must not suffice.
try:
    fd = os.open(sys.argv[1], os.O_RDWR)
except PermissionError as exc:
    if exc.errno != errno.EPERM:
        raise
else:
    os._exit(70)
if os.environ.get("MOCK_ADMIN") != "synthetic":
    os._exit(71)
os.write(1, os.read(0, 1024))
os._exit(0)
