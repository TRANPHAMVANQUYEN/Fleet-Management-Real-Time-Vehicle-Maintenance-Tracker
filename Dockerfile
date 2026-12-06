FROM php:8.3-apache-bookworm

RUN apt-get update \
    && apt-get install -y --no-install-recommends libonig-dev \
    && docker-php-ext-install pdo_mysql mbstring \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /var/www/html

COPY index.php .htaccess ./
COPY fontend/ ./fontend/
COPY backend/api.php ./backend/api.php
COPY backend/health.php ./backend/health.php
COPY backend/core/ ./backend/core/
COPY backend/controllers/ ./backend/controllers/
COPY backend/models/ ./backend/models/
COPY docker/config.php ./backend/config/config.php
COPY data/ ./data/
COPY docker/php.ini /usr/local/etc/php/conf.d/vietfleet.ini
COPY docker/apache.conf /etc/apache2/conf-available/vietfleet.conf

RUN a2enconf vietfleet \
    && chown -R www-data:www-data /var/www/html/data

EXPOSE 80
