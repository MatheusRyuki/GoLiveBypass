/* Discord falso: grava com que usuário, namespace, DNS e domínio do SELinux ele nasceu. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
static void linha(FILE *f, const char *nome, const char *arq) {
  char b[256] = "?"; FILE *r = fopen(arq, "r");
  if (r) { size_t n = fread(b, 1, sizeof b - 1, r); b[n] = 0; fclose(r); b[strcspn(b, "\n")] = 0; }
  fprintf(f, "%s=%s\n", nome, b);
}
int main(int argc, char **argv) {
  const char *casa = getenv("HOME"); char cair[512]; snprintf(cair, sizeof cair, "%s/cair", casa ? casa : "/tmp");
  FILE *c = fopen(cair, "r"); int cai = c && fgetc(c) != EOF; if (c) fclose(c);
  if (cai) { fprintf(stderr, "FATAL: GPU process isn't usable. Goodbye.\n"); return 1; }
  char ns[128] = "?"; ssize_t n = readlink("/proc/self/ns/net", ns, sizeof ns - 1); if (n > 0) ns[n] = 0;
  const char *h = getenv("HOME"); char tmp[512], fim[512];
  snprintf(tmp, sizeof tmp, "%s/prova.tmp", h ? h : "/tmp"); snprintf(fim, sizeof fim, "%s/prova.txt", h ? h : "/tmp");
  FILE *f = fopen(tmp, "w"); if (!f) { perror("prova"); return 3; }
  fprintf(f, "uid=%d\ngid=%d\nnetns=%s\n", getuid(), getgid(), ns);
  linha(f, "dns", "/etc/resolv.conf"); linha(f, "selinux", "/proc/self/attr/current");
  fclose(f); rename(tmp, fim); sleep(argc > 1 ? atoi(argv[1]) : 3600); return 0;
}
