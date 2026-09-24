# syntax=docker/dockerfile:1
FROM php:8.3-fpm-alpine

RUN --mount=type=cache,target=/var/cache/apk \
    apk add \
        git \
        freetype-dev \
        icu-dev \
        libjpeg-turbo-dev \
        libpng-dev \
        libpq-dev \
        libzip-dev \
        unzip \
        zip \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-configure intl \
    && docker-php-ext-install \
        gd \
        intl \
        opcache \
        pdo \
        pdo_pgsql \
        zip

RUN --mount=type=cache,target=/var/cache/apk \
    apk add $PHPIZE_DEPS \
    && pecl install pcov \
    && docker-php-ext-enable pcov

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

COPY docker/php/php.ini /usr/local/etc/php/conf.d/app.ini

# The php service runs under the host UID (compose.yaml "user:"), and Docker
# copies this directory's mode into any fresh composer_cache volume, so any
# UID can write the Composer cache.
RUN mkdir -p /composer && chmod 1777 /composer

WORKDIR /srv
