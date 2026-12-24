FROM node:24-bookworm

# Every program that starts in a house or silo loads crumbs.so, which notes the files
# it looks for. The workload runs as "node", so it cannot remove this.
COPY crumbs.c /tmp/crumbs.c
RUN gcc -shared -fPIC -O2 -Wall -o /usr/lib/crumbs.so /tmp/crumbs.c -ldl \
 && rm /tmp/crumbs.c \
 && mkdir -p /home/demo /work /sandbox /agent \
 && chown -R node:node /home/demo /mnt /work /sandbox /agent \
 && echo /usr/lib/crumbs.so > /etc/ld.so.preload

WORKDIR /sandbox
USER node
