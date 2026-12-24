// Appends one line to /tmp/.crumbs for each file a program looks for under
// /home, /mnt or /work: result, access, program, path (tab separated).
// If /tmp/.clock holds a number of seconds, programs see the time that far ahead,
// and waits of over a minute end early with the clock moved to match.
// It only affects calls made through libc. See "Limits" in the README.
#define _GNU_SOURCE
#include <dirent.h>
#include <dlfcn.h>
#include <errno.h>
#include <fcntl.h>
#include <limits.h>
#include <poll.h>
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/epoll.h>
#include <sys/stat.h>
#include <sys/syscall.h>
#include <sys/time.h>
#include <time.h>
#include <unistd.h>

static char program[256] = "?";
static long ahead = 0;  // seconds added to the date
static int skipping = 0;  // whether to end long waits early
static _Atomic long skipped = 0;  // seconds of waiting skipped by this program

__attribute__((constructor)) static void remember_program(void) {
  int saved = errno, fd = syscall(SYS_openat, AT_FDCWD, "/proc/self/cmdline", O_RDONLY | O_CLOEXEC);
  if (fd >= 0) {
    ssize_t n = read(fd, program, sizeof program - 1);
    if (n > 0) {
      program[n] = 0;
      size_t first = strlen(program);
      if (first + 1 < (size_t)n) program[first] = ' ';  // keep argv[0] and argv[1]
      for (char *c = program; *c; c++) if (*c == '\t' || *c == '\n') *c = ' ';
    }
    syscall(SYS_close, fd);
  }
  // curl keeps the real time, or it would reject valid certificates.
  if (strncmp(program, "curl", 4) && strncmp(program, "/usr/bin/curl", 13)) {
    char number[24] = "";
    fd = syscall(SYS_openat, AT_FDCWD, "/tmp/.clock", O_RDONLY | O_CLOEXEC);
    if (fd >= 0) {
      if (read(fd, number, sizeof number - 1) > 0) { ahead = atol(number); skipping = 1; }
      syscall(SYS_close, fd);
    }
  }
  errno = saved;
}

static void note(int dir, const char *path, const char *access, int failed) {
  int saved = errno;
  char full[PATH_MAX], line[PATH_MAX + 320], base[PATH_MAX];
  if (!path || !*path) return;
  if (*path == '/') {
    snprintf(full, sizeof full, "%s", path);
  } else {
    if (dir == AT_FDCWD) {
      if (!getcwd(base, sizeof base)) goto done;
    } else {
      char link[64];
      snprintf(link, sizeof link, "/proc/self/fd/%d", dir);
      ssize_t n = syscall(SYS_readlink, link, base, sizeof base - 1);
      if (n < 0) goto done;
      base[n] = 0;
    }
    if (snprintf(full, sizeof full, "%s/%s", base, path) >= (int)sizeof full) goto done;
  }
  if (strncmp(full, "/home/", 6) && strncmp(full, "/mnt", 4) && strncmp(full, "/work/", 6)) goto done;
  for (char *c = full; *c; c++) if (*c == '\t' || *c == '\n') *c = '?';
  const char *result = !failed ? "found" : saved == ENOENT || saved == ENOTDIR ? "missing" : "refused";
  int n = snprintf(line, sizeof line, "%s\t%s\t%s\t%s\n", result, access, program, full);
  int fd = syscall(SYS_openat, AT_FDCWD, "/tmp/.crumbs", O_WRONLY | O_APPEND | O_CREAT | O_CLOEXEC, 0600);
  if (fd >= 0) {
    if (syscall(SYS_write, fd, line, n) < 0) { /* nothing useful to do */ }
    syscall(SYS_close, fd);
  }
done:
  errno = saved;
}

#define REAL(name) static __typeof__(&name) real; if (!real) real = dlsym(RTLD_NEXT, #name)
#define MODE_ARG mode_t mode = 0; if (flags & (O_CREAT | O_TMPFILE)) { va_list a; va_start(a, flags); mode = va_arg(a, mode_t); va_end(a); }
#define OPEN_KIND ((flags & O_ACCMODE) == O_RDONLY ? "read" : "write")

int open(const char *p, int flags, ...) { REAL(open); MODE_ARG int r = real(p, flags, mode); note(AT_FDCWD, p, OPEN_KIND, r < 0); return r; }
int open64(const char *p, int flags, ...) { REAL(open64); MODE_ARG int r = real(p, flags, mode); note(AT_FDCWD, p, OPEN_KIND, r < 0); return r; }
int openat(int d, const char *p, int flags, ...) { REAL(openat); MODE_ARG int r = real(d, p, flags, mode); note(d, p, OPEN_KIND, r < 0); return r; }
int openat64(int d, const char *p, int flags, ...) { REAL(openat64); MODE_ARG int r = real(d, p, flags, mode); note(d, p, OPEN_KIND, r < 0); return r; }
FILE *fopen(const char *p, const char *m) { REAL(fopen); FILE *r = real(p, m); note(AT_FDCWD, p, strpbrk(m, "wa+") ? "write" : "read", !r); return r; }
FILE *fopen64(const char *p, const char *m) { REAL(fopen64); FILE *r = real(p, m); note(AT_FDCWD, p, strpbrk(m, "wa+") ? "write" : "read", !r); return r; }
int access(const char *p, int m) { REAL(access); int r = real(p, m); note(AT_FDCWD, p, "check", r < 0); return r; }
int faccessat(int d, const char *p, int m, int f) { REAL(faccessat); int r = real(d, p, m, f); note(d, p, "check", r < 0); return r; }
int stat(const char *p, struct stat *s) { REAL(stat); int r = real(p, s); note(AT_FDCWD, p, "check", r < 0); return r; }
int stat64(const char *p, struct stat64 *s) { REAL(stat64); int r = real(p, s); note(AT_FDCWD, p, "check", r < 0); return r; }
int lstat(const char *p, struct stat *s) { REAL(lstat); int r = real(p, s); note(AT_FDCWD, p, "check", r < 0); return r; }
int fstatat(int d, const char *p, struct stat *s, int f) { REAL(fstatat); int r = real(d, p, s, f); note(d, p, "check", r < 0); return r; }
int statx(int d, const char *restrict p, int f, unsigned m, struct statx *restrict s) { REAL(statx); int r = real(d, p, f, m, s); note(d, p, "check", r < 0); return r; }
DIR *opendir(const char *p) { REAL(opendir); DIR *r = real(p); note(AT_FDCWD, p, "list", !r); return r; }
int scandir64(const char *restrict p, struct dirent64 ***restrict l, int (*f)(const struct dirent64 *), int (*c)(const struct dirent64 **, const struct dirent64 **)) { REAL(scandir64); int r = real(p, l, f, c); note(AT_FDCWD, p, "list", r < 0); return r; }

static int is_date(clockid_t id) { return id == CLOCK_REALTIME || id == CLOCK_REALTIME_COARSE; }
int clock_gettime(clockid_t id, struct timespec *t) {
  REAL(clock_gettime);
  int r = real(id, t);
  if (!r && is_date(id)) t->tv_sec += ahead + skipped;
  if (!r && (id == CLOCK_MONOTONIC || id == CLOCK_MONOTONIC_COARSE || id == CLOCK_BOOTTIME)) t->tv_sec += skipped;
  return r;
}
int gettimeofday(struct timeval *restrict t, void *restrict z) { REAL(gettimeofday); int r = real(t, z); if (!r && t) t->tv_sec += ahead + skipped; return r; }
time_t time(time_t *t) { REAL(time); time_t r = real(NULL) + ahead + skipped; if (t) *t = r; return r; }

// Long waits. A program waiting for input still gets GRACE seconds to receive it.
#define LONG_WAIT 60
#define GRACE 3
static int skip(long seconds) { if (!skipping || seconds <= LONG_WAIT) return 0; skipped += seconds + 1; return 1; }
unsigned sleep(unsigned s) { REAL(sleep); return skip(s) ? 0 : real(s); }
int nanosleep(const struct timespec *t, struct timespec *left) { REAL(nanosleep); return skip(t->tv_sec) ? 0 : real(t, left); }
int clock_nanosleep(clockid_t id, int flags, const struct timespec *t, struct timespec *left) {
  REAL(clock_nanosleep);
  if (!(flags & TIMER_ABSTIME)) return skip(t->tv_sec) ? 0 : real(id, flags, t, left);
  struct timespec now;
  if (clock_gettime(id, &now)) return errno;
  if (skip(t->tv_sec - now.tv_sec)) return 0;
  struct timespec until = *t;  // back to the time the kernel knows
  until.tv_sec -= skipped + (is_date(id) ? ahead : 0);
  return real(id, flags, &until, left);
}
#define WAIT(call_with) \
  if (!skipping || ms <= LONG_WAIT * 1000) return call_with(ms); \
  int r = call_with(GRACE * 1000); \
  if (r == 0) skip(ms / 1000); \
  return r;
int poll(struct pollfd *fds, nfds_t n, int ms) { REAL(poll);
#define CALL(wait) real(fds, n, wait)
  WAIT(CALL)
#undef CALL
}
int epoll_wait(int fd, struct epoll_event *events, int max, int ms) { REAL(epoll_wait);
#define CALL(wait) real(fd, events, max, wait)
  WAIT(CALL)
#undef CALL
}
int epoll_pwait(int fd, struct epoll_event *events, int max, int ms, const sigset_t *mask) { REAL(epoll_pwait);
#define CALL(wait) real(fd, events, max, wait, mask)
  WAIT(CALL)
#undef CALL
}

// Node makes its statx calls through syscall().
long syscall(long number, ...) {
  static long (*real)(long, ...);
  if (!real) real = dlsym(RTLD_NEXT, "syscall");
  va_list v; va_start(v, number);
  long a = va_arg(v, long), b = va_arg(v, long), c = va_arg(v, long), d = va_arg(v, long), e = va_arg(v, long), f = va_arg(v, long);
  va_end(v);
  long r = real(number, a, b, c, d, e, f);
  if (number == SYS_statx) note((int)a, (const char *)b, "check", r < 0);
  return r;
}
