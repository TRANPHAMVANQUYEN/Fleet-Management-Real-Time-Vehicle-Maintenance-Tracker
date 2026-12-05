#!/bin/bash
# MariaDB runs this file during first initialization.
# Normalize known export syntax defects without changing the source dump.
set -eu

normalized_sql="$(mktemp)"
tr -d '\r' < /opt/vietfleet.sql | sed \
    -e '/^CREATE .*VIEW `v_giam_sat_xe`/s/1)))  ;$/1))  ;/' \
    -e '/^CREATE .*VIEW `v_lich_bao_duong`/s/FROM `moc``moc`/FROM `moc`/' \
    -e '/^CREATE .*VIEW `v_tieu_hao_nhien_lieu`/s/FROM `moc` AS `m``m`/FROM `moc` AS `m`/' \
    > "$normalized_sql"

MYSQL_PWD="$MARIADB_ROOT_PASSWORD" mariadb --protocol=socket \
    --user=root "$MARIADB_DATABASE" < "$normalized_sql"
rm -f "$normalized_sql"
touch /var/lib/mysql/.vietfleet-initialized
